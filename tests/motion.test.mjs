import { test } from "node:test";
import assert from "node:assert/strict";
import { orbitStep } from "../src/scene/motion.ts";

test("release is consistent across display refresh rates", () => {
  const advance = (hz) => {
    let position = 0.15,
      velocity = 3;
    for (let i = 0; i < hz / 2; i++) {
      [position, velocity] = orbitStep(position, velocity, 1, 1 / hz, false);
    }
    return [position, velocity];
  };
  const [p, v] = advance(30);
  for (const hz of [60, 90, 120, 144]) {
    const [next, rate] = advance(hz);
    assert(Math.abs(next - p) < 1e-10);
    assert(Math.abs(rate - v) < 1e-10);
  }
});
test("the grab tracks without overshoot while the release rebounds and settles", () => {
  for (const direction of [-1, 1]) {
    let position = 0,
      velocity = 0;
    for (let i = 0; i < 12; i++) {
      [position, velocity] = orbitStep(
        position,
        velocity,
        direction,
        1 / 60,
        true,
      );
      assert(Math.abs(position) < 1);
    }
    const target = 2 * direction;
    let peak = 0;
    for (let i = 0; i < 90; i++) {
      [position, velocity] = orbitStep(
        position,
        velocity,
        target,
        1 / 60,
        false,
      );
      peak = Math.max(peak, Math.abs(position));
      if (i === 35) {
        assert(Math.abs(position - target) < 0.005);
        assert(Math.abs(velocity) < 0.1);
      }
    }
    assert(peak > 2.02 && peak < 2.06);
    assert(Math.abs(position - target) < 0.0001);
    assert(Math.abs(velocity) < 0.001);
  }
});
