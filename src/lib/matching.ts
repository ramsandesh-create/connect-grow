export interface StartupMatchCriteria {
  stage: string;
  askAmount: number;
  sector: string;
}

export interface InvestorMatchCriteria {
  stagesFocus: string[];
  ticketSizeMin: number;
  ticketSizeMax: number;
  sectorsFocus: string[];
}

/**
 * Match scoring (from FR-8).
 * Stage 40% | Check size 30% | Sector 20% | Geo 10% (reserved)
 */
export function calculateMatchScore(
  startup: StartupMatchCriteria,
  investor: InvestorMatchCriteria
): number {
  let score = 0;

  if (investor.stagesFocus.map((s) => s.toLowerCase()).includes(startup.stage.toLowerCase())) {
    score += 40;
  }

  if (
    startup.askAmount >= investor.ticketSizeMin &&
    startup.askAmount <= investor.ticketSizeMax
  ) {
    score += 30;
  } else if (
    startup.askAmount * 0.2 >= investor.ticketSizeMin &&
    startup.askAmount * 0.2 <= investor.ticketSizeMax
  ) {
    score += 15;
  }

  if (investor.sectorsFocus.map((s) => s.toLowerCase()).includes(startup.sector.toLowerCase())) {
    score += 20;
  }

  return score;
}

export const SECTORS = [
  "AI/ML",
  "SaaS",
  "Fintech",
  "Healthtech",
  "Climate",
  "Consumer",
  "Marketplace",
  "Developer Tools",
  "Hardware",
  "Other",
];

export const STAGES = ["Pre-seed", "Seed", "Series A", "Series B", "Series C+"];
