import { describe, expect, test } from "vitest";
import { recordReliabilityChange } from "../src/member-reliability.ts";

function provisionalThenClean() {
  let evidence = recordReliabilityChange(
    { noShows: 0, completedSinceLastNoShow: 0 },
    "provisional_no_show",
  );
  for (let i = 0; i < 10; i += 1) {
    evidence = recordReliabilityChange(evidence, "clean_attendance");
  }
  return evidence;
}

describe("provisional no-show across clean attendance", () => {
  test("clean attendance does not clear an unsettled provisional flag", () => {
    const evidence = provisionalThenClean();
    expect(evidence.provisionalNoShow).toBe(true);
    expect(evidence.completedSinceLastNoShow).toBe(10);
  });

  test("confirming after clean attendance does not charge the no-show twice", () => {
    const confirmed = recordReliabilityChange(provisionalThenClean(), "confirmed_no_show");
    expect(confirmed.noShows).toBe(1);
    expect(confirmed.strikes).toBe(2);
    expect(confirmed.provisionalNoShow).toBe(false);
  });

  test("reversing after clean attendance still removes the provisional charge", () => {
    const reversed = recordReliabilityChange(
      provisionalThenClean(),
      "reverse_provisional_no_show",
    );
    expect(reversed.strikes).toBe(0);
    expect(reversed.provisionalNoShow).toBe(false);
  });
});
