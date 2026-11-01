import IntelligenceLoadingPanel from "@/components/ui/IntelligenceLoadingPanel";

export default function AppLoading() {
  return (
    <IntelligenceLoadingPanel
      layout="page"
      title="Preparing your intelligence workspace"
      subtitle="RivalMap is loading your current signals, company context and saved workspace state."
      accent="violet"
    />
  );
}
