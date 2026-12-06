export function resolveExpandGroup(hasGroupLayers: boolean) {
  if (!hasGroupLayers) {
    return {
      status: "missing_group_layers",
      message: "This map has no group layers. Group related layers in Map Viewer first.",
    } as const;
  }

  return {
    status: "available",
    path: "Sidebar → Layer list → Expand group",
    message: "Turn on Expand group to open group layers automatically.",
  } as const;
}
