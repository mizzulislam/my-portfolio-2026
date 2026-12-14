export const portfolioModeLabels = { analyst: "Mode FAT", creator: "Mode Seni" } as const;

export type PortfolioMode = keyof typeof portfolioModeLabels;
