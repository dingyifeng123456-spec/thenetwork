import { describe, expect, test } from "vitest";
import { boundProof } from "../src/slop-cash-bridge.ts";
import type { MarketingTask, ProofSubmission } from "../src/types.ts";

const task = { id: "task-1" } as MarketingTask;
const proof = {
  id: "proof-1",
  taskId: "task-1",
  evidenceUrl: "https://example.com/proof",
  verdict: "verified",
} as ProofSubmission;

describe("slop.cash proof binding", () => {
  test("a proof submitted for the task counts for it", () => {
    expect(boundProof(task, proof)).toBe(proof);
  });

  test("a verified proof for another task does not count", () => {
    expect(boundProof(task, { ...proof, taskId: "task-2" })).toBeNull();
  });

  test("no proof stays no proof", () => {
    expect(boundProof(task, null)).toBeNull();
    expect(boundProof(task, undefined)).toBeNull();
  });
});
