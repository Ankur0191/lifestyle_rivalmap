import RivalMapLoader from "@/components/ui/RivalMapLoader";

type Props = {
  title?: string;
  subtitle?: string;
  layout?: "panel" | "page";
  /** Accepted for backwards compatibility; the branded loader always uses RivalMap blue + amber. */
  accent?: "violet" | "blue" | "teal";
};

/** Compatibility wrapper so existing route and section loaders share the new animated experience. */
export default function IntelligenceLoadingPanel({
  title = "Aggregating intelligence…",
  subtitle = "Connecting source signals, mapping activity and preparing your intelligence view.",
  layout = "panel",
}: Props) {
  return <RivalMapLoader variant={layout} title={title} subtitle={subtitle} />;
}
