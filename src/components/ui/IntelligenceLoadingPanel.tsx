import RivalMapLoader from "@/components/ui/RivalMapLoader";

type Props = {
  title?: string;
  subtitle?: string;
  layout?: "panel" | "page";
  /** Accepted for backwards compatibility; the branded loader uses an intelligence landscape. */
  accent?: "violet" | "blue" | "teal";
};

/** Compatibility wrapper so existing route and section loaders share the new animated experience. */
export default function IntelligenceLoadingPanel({
  title = "Mapping the intelligence landscape",
  subtitle = "Preparing the evidence and signals for your workspace.",
  layout = "panel",
}: Props) {
  return <RivalMapLoader variant={layout} title={title} subtitle={subtitle} />;
}
