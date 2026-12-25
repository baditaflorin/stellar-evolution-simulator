import { afterEach, describe, expect, it, vi } from "vitest";
import { estimateMainSequenceLifetimeGyr } from "./classifier";
import { formatAgeGyr } from "./format";
import { simulateStellarEvolution } from "./pyodideBridge";
import { STELLAR_MODEL_SOURCE } from "./pythonModel";

afterEach(() => {
  delete window.loadPyodide;
  document.head.innerHTML = "";
});

describe("simulateStellarEvolution", () => {
  it("gives the film the same main sequence as the panel", async () => {
    const set = vi.fn();
    window.loadPyodide = vi.fn().mockResolvedValue({
      globals: { set },
      runPythonAsync: vi.fn().mockResolvedValue("{}"),
    });
    const run = simulateStellarEvolution({ massSolar: 12 }, () => undefined);
    document.querySelector("script")?.dispatchEvent(new Event("load"));

    // The empty answer of this stand-in for Python is refused; what it was asked counts.
    await expect(run).rejects.toThrow();
    expect(JSON.parse(set.mock.calls[0][1] as string)).toEqual({
      massSolar: 12,
      mainSequenceGyr: estimateMainSequenceLifetimeGyr(12),
    });
    expect(STELLAR_MODEL_SOURCE).toContain('payload["mainSequenceGyr"]');
    expect(STELLAR_MODEL_SOURCE).not.toContain("** -2.5");
  });
});

describe("formatAgeGyr", () => {
  it("counts ages under a million years in years", () => {
    expect(formatAgeGyr(0.0001)).toBe("100,000 years");
    expect(formatAgeGyr(0.02)).toBe("20 Myr");
    expect(formatAgeGyr(10)).toBe("10 Gyr");
  });
});
