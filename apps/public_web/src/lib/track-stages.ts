/**
 * Presentation only: groups the receiver-facing statuses (STATUS in ./track) into the five
 * stages drawn on the tracking page. Statuses off the normal path (cancelled, failed,
 * returning, returned) have no stage and are shown on their own.
 */
export const STAGES: [string, string][] = [
  ["Finding a driver", "ሾፌር መፈለግ"],
  ["To pickup", "ወደ መጫኛ"],
  ["Loading", "መጫን"],
  ["On the way", "በመንገድ ላይ"],
  ["Delivered", "ደርሷል"],
];

const STAGE_OF: Record<string, number> = {
  SEARCHING: 0,
  DRIVER_ASSIGNED: 1,
  ARRIVED_AT_PICKUP: 1,
  LOADING: 2,
  IN_TRANSIT: 3,
  ARRIVED_AT_DROPOFF: 3,
  DELIVERED: 4,
  COMPLETED: 4,
};

/** Index into STAGES, or null for a status off the normal path or unknown. */
export function stageOf(status: string): number | null {
  return STAGE_OF[status] ?? null;
}

export type Tone = "progress" | "done" | "stopped" | "returning";

export function toneOf(status: string): Tone {
  if (status === "DELIVERED" || status === "COMPLETED") return "done";
  if (status === "CANCELLED" || status === "DELIVERY_FAILED") return "stopped";
  if (status === "RETURNING" || status === "RETURNED") return "returning";
  return "progress";
}
