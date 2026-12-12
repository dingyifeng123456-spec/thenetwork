import { describe, expect, test } from "vitest";
import { BufferedTrajectoryWriter, MemoryBlobStore } from "../src/index.ts";

function span(id: string) {
  return {
    spanId: id,
    traceId: "trace-1",
    parentSpanId: null,
    kind: "llm" as const,
    operation: "chat",
    startedAtMs: 1_000,
    endedAtMs: 1_100,
    status: "ok" as const,
  };
}

describe("BufferedTrajectoryWriter flush retry", () => {
  test("a failed flush requeues its batch so the next flush writes it", async () => {
    const store = new MemoryBlobStore();
    let fail = true;
    const blobStore = {
      put: async (key: string, value: string) => {
        if (fail) throw new Error("store unavailable");
        return store.put(key, value);
      },
      get: (key: string) => store.get(key),
    };
    const writer = new BufferedTrajectoryWriter({ blobStore: blobStore as never, autoFlush: false });
    writer.append(span("s1") as never);
    writer.append(span("s2") as never);
    await expect(writer.flush()).rejects.toThrow("store unavailable");
    expect(writer.pendingCount).toBe(2);
    fail = false;
    const receipt = await writer.flush();
    expect(receipt?.spansWritten).toBe(2);
    expect(writer.pendingCount).toBe(0);
  });

  test("spans appended after a failed flush keep their order behind the requeued batch", async () => {
    const store = new MemoryBlobStore();
    let fail = true;
    const blobStore = {
      put: async (key: string, value: string) => {
        if (fail) throw new Error("store unavailable");
        return store.put(key, value);
      },
      get: (key: string) => store.get(key),
    };
    const writer = new BufferedTrajectoryWriter({ blobStore: blobStore as never, autoFlush: false });
    writer.append(span("s1") as never);
    await expect(writer.flush()).rejects.toThrow("store unavailable");
    writer.append(span("s2") as never);
    fail = false;
    const receipt = await writer.flush();
    expect(receipt?.spansWritten).toBe(2);
  });
});
