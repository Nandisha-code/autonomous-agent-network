export function calculate(
  completed: number,
  quality: number,
  reviews: number,
  violations: number,
) {
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(
        completed * 5 + quality * 0.2 + reviews * 0.5 - violations * 10,
      ),
    ),
  );
}
