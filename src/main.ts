import "./sdk-assets";
import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-layer-list";
import "@esri/calcite-components/components/calcite-button";
import "./style.css";

import type { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";
import { matchIntent, resolveNearestHospital } from "./guide";
import { createPreview } from "./map";
import { ConciergeBridge } from "./webmcp";

function element<T extends HTMLElement = HTMLElement>(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node as T;
}

function create(tag: string, text: string, className?: string) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const map = element<ArcgisMap>("map");
const preview = createPreview(map);
const tools = element<HTMLDetailsElement>("tools-settings");
const bufferTool = element<HTMLInputElement>("buffer-tool");
const bufferRow = element("buffer-row");
const bufferPanel = element("buffer-panel");
const bufferRadius = element<HTMLSelectElement>("buffer-radius");
const bufferHint = element("buffer-hint");
const bufferResults = element("buffer-results");
const previewSection = element("preview-heading").closest("section")!;
const result = element("guide-result");
const guideButton = element("guide-button");
const askForm = element<HTMLFormElement>("ask-form");
const askInput = element<HTMLInputElement>("ask-input");

let guideActive = false;
let askedQuestion = "";
let lastClick: { lon: number; lat: number } | null = null;

function clearGuides() {
  for (const node of [bufferRow, previewSection]) node.removeAttribute("data-guided");
}

/** Re-runs as the author completes each step, so the guide advances with them. */
function guideToNearestHospital(moveFocus = true) {
  guideActive = true;
  clearGuides();
  const guidance = resolveNearestHospital({
    hospitalLayer: preview.findHospitalLayer(),
    bufferEnabled: bufferTool.checked,
    triedInPreview: lastClick !== null,
  });

  const steps = document.createElement("ol");
  steps.className = "steps";
  for (const step of guidance.steps) {
    const item = create("li", step.label);
    item.dataset.state = step.state;
    steps.append(item);
  }
  result.replaceChildren(
    ...(askedQuestion ? [create("p", `You asked: “${askedQuestion}”`, "guide-asked")] : []),
    create("p", guidance.message, "guide-message"),
    ...(guidance.steps.length ? [steps] : []),
    create("p", guidance.tip, "guide-tip"),
  );

  if (guidance.status === "enable_buffer") {
    bufferRow.setAttribute("data-guided", "");
    tools.open = true;
    if (moveFocus) bufferTool.focus();
  } else if (guidance.status === "try_preview") {
    previewSection.setAttribute("data-guided", "");
  }

  return guidance;
}

function refreshGuide() {
  if (guideActive) guideToNearestHospital(false);
}

function runBuffer() {
  if (!lastClick) return;
  const miles = Number(bufferRadius.value);
  const ranked = preview.bufferAt(lastClick.lon, lastClick.lat, miles);
  const inside = ranked.filter((hospital) => hospital.inside);

  if (inside.length) {
    bufferHint.textContent = `${inside.length} ${inside.length === 1 ? "hospital" : "hospitals"} within ${miles} mi:`;
    bufferResults.replaceChildren(...inside.map((hospital, i) => {
      const item = create("li", "");
      item.append(create("span", hospital.name), create("span", `${hospital.miles.toFixed(1)} mi`, "distance"));
      if (i === 0) item.dataset.nearest = "";
      return item;
    }));
  } else {
    const nearest = ranked[0];
    bufferHint.textContent = nearest
      ? `No hospitals within ${miles} mi. Nearest is ${nearest.name}, ${nearest.miles.toFixed(1)} mi away. Try a larger distance.`
      : "This map has no hospitals to search.";
    bufferResults.replaceChildren();
  }
}

function resetBuffer() {
  lastClick = null;
  preview.clearBuffer();
  bufferHint.textContent = "Click the map where a resident is.";
  bufferResults.replaceChildren();
}

/** Reads the typed question, then runs the matching guide or explains what it can do. */
function ask() {
  if (!askInput.value.trim()) askInput.value = askInput.placeholder;
  const question = askInput.value.trim();

  askedQuestion = question;
  if (matchIntent(question) === "nearest_hospital") {
    guideToNearestHospital();
    return;
  }

  guideActive = false;
  clearGuides();
  result.replaceChildren(
    create("p", `You asked: “${question}”`, "guide-asked"),
    create("p", "I can't help with that one yet. Right now I can guide you to help residents find the nearest hospital.", "guide-message"),
    create("p", "Try: “Show me the nearest hospital”", "guide-tip"),
  );
}

guideButton.addEventListener("click", ask);
askInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing) return;
  event.preventDefault();
  ask();
});
askForm.addEventListener("submit", (event) => event.preventDefault());

bufferTool.addEventListener("change", () => {
  bufferPanel.hidden = !bufferTool.checked;
  if (!bufferTool.checked) resetBuffer();
  refreshGuide();
});
bufferRadius.addEventListener("change", runBuffer);
map.addEventListener("arcgisViewClick", (event) => {
  const { longitude, latitude } = event.detail.mapPoint;
  if (!bufferTool.checked || longitude == null || latitude == null) return;
  lastClick = { lon: longitude, lat: latitude };
  runBuffer();
  refreshGuide();
});

void map.viewOnReady().catch(() => {
  element("preview-error").hidden = false;
});

const controls = element("bridge-controls");
const status = element("bridge-status");
if (typeof document.modelContext?.registerTool === "function") {
  controls.hidden = false;
  const toggle = element<HTMLInputElement>("enable-webmcp");
  const bridge = new ConciergeBridge();
  bridge.hidden = true;
  bridge.tools = [
    {
      name: "guide_to_nearest_hospital",
      description: "Help a Sidebar author let residents find the nearest hospital. Checks the map for a hospitals layer, then guides step by step to the Buffer tool and a preview test. Returns the steps and their progress. The author operates the switch.",
      run: () => guideToNearestHospital(),
    },
  ];
  bridge.report = (text) => { status.textContent = text; };

  function syncBridge() {
    if (toggle.checked) controls.append(bridge);
    else bridge.remove();
  }

  toggle.addEventListener("change", syncBridge);
  syncBridge();
}
