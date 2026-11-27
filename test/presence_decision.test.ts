import test from "node:test";
import assert from "node:assert/strict";
import { decideOnlineSummary } from "../src/presence_service.ts";

test("an online member makes the nonprofit workspace active", () => {
  assert.deepEqual(decideOnlineSummary([{ id: "volunteer-4" }]), { onlineCount: 1, status: "active" });
  assert.deepEqual(decideOnlineSummary([]), { onlineCount: 0, status: "quiet" });
});
