import "./sdk-assets";
import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-layer-list";
import "@esri/calcite-components/components/calcite-button";
import "./style.css";

import type { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";
import type { ArcgisLayerList } from "@arcgis/map-components/components/arcgis-layer-list";
import { resolveExpandGroup } from "./guide";
import { createPreview } from "./map";
import { ConciergeBridge } from "./webmcp";

function element<T extends HTMLElement = HTMLElement>(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node as T;
}

const map = element<ArcgisMap>("map");
const preview = createPreview(map, element<ArcgisLayerList>("layer-list"));
const fixture = element<HTMLSelectElement>("map-fixture");
const settings = element<HTMLDetailsElement>("layer-list-settings");
const expandGroup = element<HTMLInputElement>("expand-group");
const settingRow = element("expand-group-row");
const result = element("guide-result");

function guideToExpandGroup() {
  const guidance = resolveExpandGroup(preview.hasGroupLayers());
  settingRow.toggleAttribute("data-guided", guidance.status === "available");

  if (guidance.status === "available") {
    settings.open = true;
    expandGroup.focus();
    result.textContent = `${guidance.path}. ${guidance.message}`;
  } else {
    result.textContent = guidance.message;
  }

  return guidance;
}

function loadSelectedFixture() {
  preview.loadFixture(fixture.value === "grouped");
  expandGroup.disabled = !preview.hasGroupLayers();
  result.textContent = "";
  settingRow.removeAttribute("data-guided");
}

fixture.addEventListener("change", loadSelectedFixture);
expandGroup.addEventListener("change", () => preview.setExpandGroups(expandGroup.checked));
element("guide-button").addEventListener("click", guideToExpandGroup);
settings.addEventListener("toggle", () => {
  if (!settings.open) settingRow.removeAttribute("data-guided");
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
  bridge.guide = guideToExpandGroup;
  bridge.report = (text) => { status.textContent = text; };

  function syncBridge() {
    if (toggle.checked) controls.append(bridge);
    else bridge.remove();
  }

  toggle.addEventListener("change", syncBridge);
  syncBridge();
}
