import Graphic from "@arcgis/core/Graphic.js";
import ArcGISMap from "@arcgis/core/Map.js";
import Point from "@arcgis/core/geometry/Point.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import GroupLayer from "@arcgis/core/layers/GroupLayer.js";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol.js";
import type { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";
import type { ArcgisLayerList } from "@arcgis/map-components/components/arcgis-layer-list";

function pointLayer(title: string, color: string, points: [number, number][]) {
  const symbol = new SimpleMarkerSymbol({
    color,
    size: 11,
    outline: { color: "white", width: 1.5 },
  });

  return new GraphicsLayer({
    title,
    graphics: points.map(([longitude, latitude]) => new Graphic({
      geometry: new Point({ longitude, latitude }),
      symbol,
    })),
  });
}

export function createPreview(mapElement: ArcgisMap, layerList: ArcgisLayerList) {
  const map = new ArcGISMap();
  let expandGroups = false;

  function loadFixture(grouped: boolean) {
    const hospitals = pointLayer("Hospitals", "#a6294d", [
      [-117.1825, 34.0556], [-117.217, 34.039],
    ]);
    const fireStations = pointLayer("Fire stations", "#a34d12", [
      [-117.162, 34.061], [-117.198, 34.062],
    ]);
    const shelters = pointLayer("Shelters", "#1a6b86", [[-117.181, 34.076]]);
    const emergencyLayers = grouped
      ? [new GroupLayer({ title: "Emergency facilities", layers: [hospitals, fireStations] })]
      : [hospitals, fireStations];

    // Reuse the same map and view while changing the operational layers.
    map.removeAll();
    map.addMany([...emergencyLayers, shelters]);
  }

  layerList.listItemCreatedFunction = ({ item }) => {
    if (item.layer?.type === "group") item.open = expandGroups;
  };

  function setExpandGroups(value: boolean) {
    expandGroups = value;
    for (const item of layerList.operationalItems ?? []) {
      if (item.layer?.type === "group") item.open = value;
    }
  }

  loadFixture(true);
  mapElement.map = map;

  return {
    loadFixture,
    setExpandGroups,
    hasGroupLayers: () => map.layers.some((layer) => layer.type === "group"),
  };
}
