import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { SimulationResult } from "../model/schema";
import { StarLifeCanvas } from "./StarLifeCanvas";

const result = {
  track: Array.from({ length: 111 }, (_, index) => ({
    ageGyr: index,
    phase: "Main sequence",
    radiusSolar: 1,
    luminositySolar: 1,
    effectiveTemperatureK: 5772,
  })),
} as unknown as SimulationResult;

let now = 1000;
let frames: Array<FrameRequestCallback | null> = [];

function watch(ms: number) {
  for (const end = now + ms; now < end; ) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((callback) => callback?.(now)));
  }
}

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    frames.push(callback),
  );
  vi.stubGlobal("cancelAnimationFrame", (id: number) => (frames[id - 1] = null));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("holds the picture on Pause, goes on from there on Play, and stops at the end", () => {
  const onEnded = vi.fn();
  const film = (isPlaying: boolean, playbackKey = 0) => (
    <StarLifeCanvas
      massSolar={1}
      result={result}
      isPlaying={isPlaying}
      playbackKey={playbackKey}
      onEnded={onEnded}
    />
  );
  const age = () => Number(screen.getByText(/Gyr|years/).textContent?.split(" ")[0]);
  const { rerender } = render(film(true));

  watch(4000);
  const paused = age();
  expect(paused).toBeGreaterThanOrEqual(38);

  rerender(film(false));
  watch(3000);
  expect(age()).toBe(paused);

  rerender(film(true));
  watch(1000);
  expect(age()).toBeGreaterThan(paused + 7);
  expect(age()).toBeLessThan(paused + 12);

  watch(8000);
  expect(age()).toBe(110);
  expect(onEnded).toHaveBeenCalledTimes(1);

  rerender(film(true, 1));
  watch(500);
  expect(age()).toBeLessThan(7);
});
