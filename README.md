# Sidebar Concierge

**[Try the live demo →](https://aashisho1o1.github.io/Insta-Apps/)**

A small, independent prototype for ArcGIS Instant Apps authors. It answers one question: **How can residents find the nearest hospital?** It checks the author's map first, then guides them step by step to Sidebar's Buffer tool and a test in the preview. For directions as well, it points to the Nearby template.

## Run locally

Use Node.js 22.12+.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The preview uses sample graphics, locally served SDK assets and Esri's public basemap tiles. It requires no ArcGIS account or API key. Offline, the basemap is blank, but the guide and the distance search still work.

## Try it in 45 seconds

1. Type a question such as *show me the nearest hospital* and press **Enter** or click **Guide me**. Matching is keyword-based and tolerates typos, so it works offline. The guide confirms the map has a **Hospitals** layer, opens **Tools**, and focuses **Buffer**.
2. Press **Space** to turn it on. The guide moves to step 3.
3. Click the map. The preview draws a 2-mile buffer and lists hospitals inside it, nearest first. Change **Within** to see the answer when none are in range.

### Try the browser tool

**Guide me** runs in WebGL-capable browsers without WebMCP. To try the native browser tool, use a recent Chrome build, enable the experimental WebMCP setting at `chrome://flags/#enable-webmcp-testing`, relaunch, and reopen the local app. Once **WebMCP** shows **Ready**, run this in the page's DevTools console:

```js
const [tool] = await document.modelContext.getTools();
await document.modelContext.executeTool(tool, {});
```

 Uncheck **WebMCP** and run `await document.modelContext.getTools()` again to observe the tool's removal. The checkbox mounts or removes the bridge. The bridge owns the registration's abort signal.

## Where to look

| File | Responsibility |
| --- | --- |
| `src/guide.ts` | The step-by-step guide, as a pure function of map state |
| `src/main.ts` | Shared guide action, result, and keyboard focus |
| `src/map.ts` | Sample map, Layer List preview, and buffer search |
| `src/webmcp.ts` | One native WebMCP tool and its lifecycle |
| `src/sdk-assets.ts` | Local SDK asset paths |

Type-check with `npm run check` and create a static build with `npm run build`. The switch only changes this prototype's preview.

[Esri’s November 2026 Sidebar update](https://www.esri.com/arcgis-blog/products/instant-apps/announcements/whats-new-in-sidebar-november-2026) · [Chrome’s WebMCP imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
