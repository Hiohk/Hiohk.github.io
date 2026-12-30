export function renderRatio(
  width: number,
  height: number,
  dpr: number,
  limit: number,
) {
  const pixels = Math.max(1, width * height);
  const constrained =
    "deviceMemory" in navigator && Number(navigator.deviceMemory) <= 4;
  return Math.min(
    dpr,
    limit,
    constrained ? 1.25 : 2,
    Math.sqrt((constrained ? 1_500_000 : 4_000_000) / pixels),
  );
}
