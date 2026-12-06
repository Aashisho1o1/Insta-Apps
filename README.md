# Sidebar Concierge

A small, independent prototype for ArcGIS Instant Apps authors. It answers one question: **How do I make folders open automatically?** The answer depends on whether the current map contains group layers.

## Run locally

Use Node.js 22.12+.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The preview uses sample graphics and locally served SDK assets. It requires no ArcGIS account, API key, or map service.

## Try it in 45 seconds

1. Keep **Grouped layers** selected and click **Guide me**. The guide opens **Layer list** and focuses **Expand group**.
2. Press **Space** to turn it on. **Emergency facilities** opens in the preview's real ArcGIS Layer List. The guide itself only navigates and explains.
3. Choose **Flat layers** and click **Guide me** again. The same question now explains the missing group-layer prerequisite.

### Try the browser tool

**Guide me** runs in WebGL-capable browsers without WebMCP. To try the native browser tool, use a recent Chrome build, enable the experimental WebMCP setting at `chrome://flags/#enable-webmcp-testing`, relaunch, and reopen the local app. Once **WebMCP** shows **Ready**, run this in the page's DevTools console:

```js
const [tool] = await document.modelContext.getTools();
await document.modelContext.executeTool(tool, {});
```

Run it on both maps. Uncheck **WebMCP** and run `await document.modelContext.getTools()` again to observe the tool's removal. The checkbox mounts or removes the bridge. The bridge owns the registration's abort signal.

## Where to look

| File | Responsibility |
| --- | --- |
| `src/guide.ts` | One rule and its two outcomes |
| `src/main.ts` | Shared guide action, result, and keyboard focus |
| `src/map.ts` | Map fixtures and Layer List preview |
| `src/webmcp.ts` | One native WebMCP tool and its lifecycle |
| `src/sdk-assets.ts` | Local SDK asset paths |

Type-check with `npm run check` and create a static build with `npm run build`. The switch only changes this prototype's preview.

[Esri’s November 2026 Sidebar update](https://www.esri.com/arcgis-blog/products/instant-apps/announcements/whats-new-in-sidebar-november-2026) · [Chrome’s WebMCP imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
