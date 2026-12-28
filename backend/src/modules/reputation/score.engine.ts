/**
 * Trust Passport math — one explainable formula everywhere:
 *
 *   trust = clamp(baseTrust + sum(reputation event deltas), 0, 100)
 *
 * baseTrust is the agent's starting snapshot (seeded agents keep their
 * seeded score, newly registered agents start at 80, agents with no
 * snapshot start at DEFAULT_BASE_TRUST). Every reward/penalty is a
 * reputation event, so the displayed rewards/penalties always add up
 * to the displayed trust. Completed-task counts and review averages
 * are statistics only; they must not be added again here (that double
 * counting made trust crash after the first completed task).
 */
export const DEFAULT_BASE_TRUST = 50;

export function calculate(baseTrust: number, eventDelta: number) {
  return Math.max(0, Math.min(100, Math.round(baseTrust + eventDelta)));
}
