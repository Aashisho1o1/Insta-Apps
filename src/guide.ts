export type StepState = "done" | "current" | "todo";

export interface NearestHospitalState {
  /** The hospitals layer found in the author's map, if any. */
  hospitalLayer: { title: string; count: number } | null;
  bufferEnabled: boolean;
  triedInPreview: boolean;
}

/** A step-by-step answer that advances as the author completes each step. */
export function resolveNearestHospital({ hospitalLayer, bufferEnabled, triedInPreview }: NearestHospitalState) {
  const tip = "Need driving or walking directions too? The Nearby template ranks results by distance and adds directions.";

  if (!hospitalLayer) {
    return {
      status: "missing_hospital_layer",
      message: "This map has no hospitals layer. Add a point layer of hospitals in Map Viewer first.",
      steps: [],
      tip,
    } as const;
  }

  const steps: { label: string; state: StepState }[] = [
    {
      label: `Map check: found “${hospitalLayer.title}” with ${hospitalLayer.count} locations.`,
      state: "done",
    },
    {
      label: "Turn on Sidebar → Tools → Buffer, so residents can search around a spot.",
      state: bufferEnabled ? "done" : "current",
    },
    {
      label: "Try it as a resident: click the map in the preview.",
      state: !bufferEnabled ? "todo" : triedInPreview ? "done" : "current",
    },
  ];

  const status = !bufferEnabled ? "enable_buffer" : !triedInPreview ? "try_preview" : "complete";
  const message = {
    enable_buffer: "Step 2 of 3: turn on Buffer.",
    try_preview: "Step 3 of 3: click the map where a resident might be.",
    complete: "Done. Residents can now find hospitals near any spot.",
  }[status];

  return { status, path: "Sidebar → Tools → Buffer", message, steps, tip } as const;
}
