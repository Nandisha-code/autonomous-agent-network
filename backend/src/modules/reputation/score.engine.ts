export const INITIAL_TRUST_SCORE = 50;

/** TrustScore = min(100, max(0, InitialScore + Rewards - Penalties)). */
export function calculate(initialScore: number, rewards: number, penalties: number) {
  return Math.min(100, Math.max(0, Math.round(initialScore + rewards - penalties)));
}
