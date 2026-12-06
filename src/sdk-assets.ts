import config from "@arcgis/core/config.js";
import { setAssetPath as setCommonAssets } from "@arcgis/common-components";
import { setAssetPath as setMapAssets } from "@arcgis/map-components";
import { setAssetPath as setCalciteAssets } from "@esri/calcite-components";

const base = new URL(import.meta.env.BASE_URL, window.location.href);
config.assetsPath = new URL("sdk/core/assets/", base).href;
setCommonAssets(new URL("sdk/common/", base));
setMapAssets(new URL("sdk/map/", base));
setCalciteAssets(new URL("sdk/calcite/", base));
