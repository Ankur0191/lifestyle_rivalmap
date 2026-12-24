import DataRealmCanvas from "./DataRealmCanvas";

type LoaderVariant = "page" | "panel" | "inline";
type RivalMapLoaderProps = {
  variant?: LoaderVariant;
  title?: string;
  subtitle?: string;
  className?: string;
};

/** Shared intelligence transition. It never delays the actual content or reports fake progress. */
export default function RivalMapLoader({
  variant = "panel",
  title = "Mapping the intelligence landscape",
  subtitle = "Preparing the evidence and signals for your workspace.",
  className = "",
}: RivalMapLoaderProps) {
  if (variant === "inline") {
    return <span className={"rivalmap-realm-inline " + className} role="status" aria-label={title}>
      <span aria-hidden="true"/><span aria-hidden="true"/><span aria-hidden="true"/>
    </span>;
  }
  return <section className={"rivalmap-realm rivalmap-realm--" + variant + " " + className} role="status" aria-live="polite" aria-busy="true">
    <div className="rivalmap-realm__scene">
      <DataRealmCanvas/>
      <div className="rivalmap-realm__veil" aria-hidden="true"/>
      <div className="rivalmap-realm__copy">
        <div className="rivalmap-realm__wordmark"><strong>Rival</strong>Map<span>.</span></div>
        <h2 className="rivalmap-realm__title">{title}</h2>
        <p className="rivalmap-realm__subtitle">{subtitle}</p>
        <div className="rivalmap-realm__status"><span aria-hidden="true"/>Preparing intelligence</div>
      </div>
    </div>
  </section>;
}
