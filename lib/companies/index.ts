import { COMPANIES, minutesToCredits } from "./catalog";
import type { Company, Minutes, RoundType } from "./types";

export { COMPANIES, minutesToCredits };
export type { Company, Minutes, PhaseSlot, RoundType, RubricItem } from "./types";

export const DEFAULT_SELECTION = { companyId: "general", roundTypeId: "mixed", minutes: 15 as Minutes };

export function getCompany(id: string): Company | undefined {
  return COMPANIES.find((c) => c.id === id);
}

/** Validates a company/round/length choice. Returns null if any part is unknown or unsupported. */
export function getRound(companyId: string, roundTypeId: string, minutes: number): { company: Company; round: RoundType; minutes: Minutes } | null {
  const company = getCompany(companyId);
  const round = company?.rounds.find((r) => r.id === roundTypeId);
  if (!company || !round || !round.lengths.includes(minutes as Minutes)) return null;
  return { company, round, minutes: minutes as Minutes };
}

export const NOT_AFFILIATED = (name: string) =>
  `Cognihire isn’t affiliated with ${name}. Questions are in the style of its interviews.`;
