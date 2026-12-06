import { cpSync } from "node:fs";

const roots = {
  core: "@arcgis/core",
  map: "@arcgis/map-components/dist/cdn",
  common: "@arcgis/common-components/dist/cdn",
  calcite: "@esri/calcite-components/dist/cdn",
};

for (const [name, source] of Object.entries(roots)) {
  cpSync(`node_modules/${source}/assets`, `public/sdk/${name}/assets`, { recursive: true });
}
