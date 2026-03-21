export interface HighlightItem {
  readonly id: string;
  readonly description: string;
}

export const SITE_METADATA = {
  title: "Modern Landing Page",
  description: "Market moves before breaking news",
} as const;

export const MARKET_HIGHLIGHTS: readonly HighlightItem[] = [
  {
    id: "options-flow",
    description:
      "Advanced predictive models analyze unusual options activity and off-exchange flows to surface market-moving sentiment before it reaches retail feeds.",
  },
  {
    id: "dark-pool",
    description:
      "Advanced predictive models analyze unusual options activity and off-exchange flows to surface market-moving sentiment before it reaches retail feeds.",
  },
  {
    id: "sentiment-index",
    description:
      "Advanced predictive models analyze unusual options activity and off-exchange flows to surface market-moving sentiment before it reaches retail feeds.",
  },
  {
    id: "signal-latency",
    description:
      "Advanced predictive models analyze unusual options activity and off-exchange flows to surface market-moving sentiment before it reaches retail feeds.",
  },
];
