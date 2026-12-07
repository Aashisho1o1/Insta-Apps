import Basemap from "@arcgis/core/Basemap.js";
import Graphic from "@arcgis/core/Graphic.js";
import ArcGISMap from "@arcgis/core/Map.js";
import Point from "@arcgis/core/geometry/Point.js";
import Polygon from "@arcgis/core/geometry/Polygon.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import GroupLayer from "@arcgis/core/layers/GroupLayer.js";
import WebTileLayer from "@arcgis/core/layers/WebTileLayer.js";
import SimpleFillSymbol from "@arcgis/core/symbols/SimpleFillSymbol.js";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol.js";
import type { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";
import type { ArcgisLayerList } from "@arcgis/map-components/components/arcgis-layer-list";

type Place = [longitude: number, latitude: number, name: string];

// Fictional sample places in Redlands, CA.
const HOSPITALS: Place[] = [
  [-117.1825, 34.0556, "Sunrise Children's Clinic"],
  [-117.217, 34.039, "Valley View Medical Center"],
];
const FIRE_STATIONS: Place[] = [
  [-117.162, 34.061, "Fire Station 261"],
  [-117.198, 34.062, "Fire Station 262"],
];
const SHELTERS: Place[] = [[-117.181, 34.076, "Community Center Shelter"]];

function pointLayer(title: string, color: string, places: Place[]) {
  const symbol = new SimpleMarkerSymbol({
    color,
    size: 14,
    outline: { color: "white", width: 1.5 },
  });

  return new GraphicsLayer({
    title,
    graphics: places.map(([longitude, latitude, name]) => new Graphic({
      geometry: new Point({ longitude, latitude }),
      attributes: { name },
      symbol,
    })),
  });
}

const EARTH_MILES = 3958.8;
const RAD = Math.PI / 180;

/** Great-circle distance in miles, computed in the browser. */
function milesBetween(lon1: number, lat1: number, lon2: number, lat2: number) {
  const a = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2
    + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return EARTH_MILES * 2 * Math.asin(Math.sqrt(a));
}

/** A geodesic circle as a polygon ring, so the buffer is true to distance on the ground. */
function circle(lon: number, lat: number, miles: number) {
  const d = miles / EARTH_MILES;
  const φ1 = lat * RAD;
  const ring: number[][] = [];
  for (let i = 0; i <= 64; i++) {
    const θ = (i / 64) * 2 * Math.PI;
    const φ2 = Math.asin(Math.sin(φ1) * Math.cos(d) + Math.cos(φ1) * Math.sin(d) * Math.cos(θ));
    const λ2 = lon * RAD + Math.atan2(Math.sin(θ) * Math.sin(d) * Math.cos(φ1), Math.cos(d) - Math.sin(φ1) * Math.sin(φ2));
    ring.push([λ2 / RAD, φ2 / RAD]);
  }
  return new Polygon({ rings: [ring] });
}

export interface HospitalResult { name: string; miles: number; inside: boolean }

export function createPreview(mapElement: ArcgisMap, layerList: ArcgisLayerList) {
  // Light street basemap: no API key needed. If offline, tiles simply don't
  // load and the sample layers and guide keep working on the plain background.
  const esriTiles = (service: string) => new WebTileLayer({
    urlTemplate: `https://services.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{level}/{row}/{col}`,
    copyright: "Esri, HERE, Garmin, © OpenStreetMap contributors",
  });
  const basemap = new Basemap({
    baseLayers: [esriTiles("Canvas/World_Light_Gray_Base")],
    referenceLayers: [esriTiles("Canvas/World_Light_Gray_Reference")],
  });
  const map = new ArcGISMap({ basemap });
  let expandGroups = false;

  function loadFixture(grouped: boolean) {
    const hospitals = pointLayer("Hospitals", "#a6294d", HOSPITALS);
    const fireStations = pointLayer("Fire stations", "#a34d12", FIRE_STATIONS);
    const shelters = pointLayer("Shelters", "#1a6b86", SHELTERS);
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

  function hospitalsLayer() {
    return map.allLayers.find((layer) => layer.title === "Hospitals" && layer.type === "graphics") as GraphicsLayer | undefined;
  }

  function findHospitalLayer() {
    const layer = hospitalsLayer();
    return layer ? { title: layer.title ?? "Hospitals", count: layer.graphics.length } : null;
  }

  /** Draws the buffer in the view's graphics (outside the layer list) and ranks hospitals by distance. */
  function bufferAt(lon: number, lat: number, miles: number): HospitalResult[] {
    const results = (hospitalsLayer()?.graphics.toArray() ?? [])
      .map((graphic) => {
        const point = graphic.geometry as Point;
        const distance = milesBetween(lon, lat, point.longitude ?? 0, point.latitude ?? 0);
        return { name: String(graphic.attributes?.name ?? "Hospital"), miles: distance, inside: distance <= miles, point };
      })
      .sort((a, b) => a.miles - b.miles);

    mapElement.graphics.removeAll();
    mapElement.graphics.add(new Graphic({
      geometry: circle(lon, lat, miles),
      symbol: new SimpleFillSymbol({ color: [23, 104, 89, 0.1], outline: { color: [23, 104, 89, 0.9], width: 2 } }),
    }));
    for (const { point, inside } of results) {
      if (!inside) continue;
      mapElement.graphics.add(new Graphic({
        geometry: point,
        symbol: new SimpleMarkerSymbol({ size: 30, color: [166, 41, 77, 0.15], outline: { color: "#a6294d", width: 2 } }),
      }));
    }
    mapElement.graphics.add(new Graphic({
      geometry: new Point({ longitude: lon, latitude: lat }),
      symbol: new SimpleMarkerSymbol({ style: "x", size: 12, outline: { color: "#14262b", width: 3 } }),
    }));

    return results.map(({ name, miles: distance, inside }) => ({ name, miles: distance, inside }));
  }

  loadFixture(true);
  mapElement.map = map;

  return {
    loadFixture,
    setExpandGroups,
    findHospitalLayer,
    bufferAt,
    clearBuffer: () => mapElement.graphics.removeAll(),
    hasGroupLayers: () => map.layers.some((layer) => layer.type === "group"),
  };
}
