import type { Metadata } from "next";
import { HarvestAssistant } from "@/components/public/HarvestAssistant";

export const metadata: Metadata = {
  title: "AI Harvest Assistant",
  description: "Ask about open KrishiHaat harvests, crops and harvest dates.",
};

export default function AssistantPage() {
  return <HarvestAssistant />;
}
