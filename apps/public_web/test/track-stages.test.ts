import { describe, expect, it } from "vitest";

import { STATUS } from "../src/lib/track";
import { STAGES, stageOf, toneOf } from "../src/lib/track-stages";

describe("tracking stages", () => {
  it("places every normal-path status on a stage, in order", () => {
    const order = ["SEARCHING", "DRIVER_ASSIGNED", "ARRIVED_AT_PICKUP", "LOADING", "IN_TRANSIT", "ARRIVED_AT_DROPOFF", "DELIVERED"];
    const stages = order.map(stageOf);
    expect(stages.every((s) => s !== null)).toBe(true);
    expect([...stages].sort()).toEqual(stages);
    expect(stageOf("DELIVERED")).toBe(STAGES.length - 1);
  });

  it("keeps off-path statuses off the progress line", () => {
    for (const s of ["CANCELLED", "DELIVERY_FAILED", "RETURNING", "RETURNED", "SOMETHING_NEW"]) {
      expect(stageOf(s)).toBeNull();
    }
  });

  it("gives every known status a tone", () => {
    for (const s of Object.keys(STATUS)) expect(["progress", "done", "stopped", "returning"]).toContain(toneOf(s));
    expect(toneOf("COMPLETED")).toBe("done");
    expect(toneOf("CANCELLED")).toBe("stopped");
    expect(toneOf("RETURNED")).toBe("returning");
  });
});
