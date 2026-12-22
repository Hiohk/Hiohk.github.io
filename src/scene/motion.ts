// Exact spring solutions keep the release consistent across frame rates.
// Track the pointer without overshoot, then allow one soft rebound at the detent.
export function orbitStep(
  position: number,
  velocity: number,
  target: number,
  dt: number,
  dragging: boolean,
) {
  const offset = position - target;
  if (dragging) {
    const rate = 36,
      slope = velocity + rate * offset,
      decay = Math.exp(-rate * dt);
    return [
      target + (offset + slope * dt) * decay,
      (velocity - rate * slope * dt) * decay,
    ];
  }
  const friction = 7.8,
    frequency = 7.6;
  const decay = Math.exp(-friction * dt),
    s = Math.sin(frequency * dt),
    c = Math.cos(frequency * dt);
  const amplitude = (velocity + friction * offset) / frequency;
  const next = offset * c + amplitude * s;
  return [
    target + decay * next,
    decay * (frequency * (amplitude * c - offset * s) - friction * next),
  ];
}
