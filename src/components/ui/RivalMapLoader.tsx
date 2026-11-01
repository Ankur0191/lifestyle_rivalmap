type LoaderVariant = "page" | "panel" | "inline";

type RivalMapLoaderProps = {
  variant?: LoaderVariant;
  title?: string;
  subtitle?: string;
  className?: string;
};

const CATEGORIES = [
  { label: "CONCIERGE", tone: "blue" },
  { label: "CARDHOLDER", tone: "amber" },
  { label: "TRAVEL", tone: "blue" },
  { label: "LOYALTY", tone: "blue" },
  { label: "EXPERIENCES", tone: "amber" },
  { label: "EMPLOYEE", tone: "blue" },
] as const;

/**
 * Shared light-theme RivalMap loader. The stream graphic uses CSS/SVG only,
 * so it stays crisp at any size and does not add an image or animation library.
 */
export default function RivalMapLoader({
  variant = "panel",
  title = "Aggregating intelligence…",
  subtitle = "Connecting source signals, mapping activity and preparing your intelligence view.",
  className = "",
}: RivalMapLoaderProps) {
  if (variant === "inline") {
    return (
      <span className={"rivalmap-loader-inline " + className} role="status" aria-label={title}>
        <svg viewBox="0 0 40 24" aria-hidden="true">
          <path className="rivalmap-inline-stream rivalmap-inline-stream--blue" d="M1 6 C9 2 12 19 20 12 S31 5 39 12" />
          <path className="rivalmap-inline-stream rivalmap-inline-stream--amber" d="M1 17 C8 21 13 6 20 12 S31 19 39 11" />
          <circle className="rivalmap-inline-node" cx="20" cy="12" r="2.2" />
        </svg>
      </span>
    );
  }

  return (
    <section
      className={"rivalmap-loader rivalmap-loader--" + variant + " " + className}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="rivalmap-loader__surface">
        <div className="rivalmap-loader__eyebrow">
          <span className="rivalmap-loader__live-dot" />
          ASPIRE LIFESTYLES · INTELLIGENCE
        </div>

        <div className="rivalmap-loader__visual" aria-hidden="true">
          <svg className="rivalmap-loader__svg" viewBox="0 0 940 280" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="rivalmap-blue-flow" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9CCBFF" stopOpacity="0.15" />
                <stop offset="65%" stopColor="#1685FF" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#35B8FF" />
              </linearGradient>
              <linearGradient id="rivalmap-amber-flow" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFD8A1" stopOpacity="0.12" />
                <stop offset="58%" stopColor="#F6A623" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FFC36B" />
              </linearGradient>
              <radialGradient id="rivalmap-scan-glow">
                <stop offset="0%" stopColor="#36B9FF" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#36B9FF" stopOpacity="0" />
              </radialGradient>
            </defs>

            <g className="rivalmap-loader__grid">
              {Array.from({ length: 13 }, (_, i) => (
                <path key={"v" + i} d={"M" + (i * 54) + " 0 V280"} />
              ))}
              {[35, 75, 115, 155, 195, 235, 275].map(y => (
                <path key={"h" + y} d={"M0 " + y + " H700"} />
              ))}
            </g>

            <circle className="rivalmap-loader__scan-glow" cx="690" cy="140" r="80" fill="url(#rivalmap-scan-glow)" />
            <g fill="none" strokeLinecap="round">
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue" d="M-12 38 C90 10 146 76 234 85 S413 154 515 145 S632 140 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--slow" d="M-12 58 C96 30 141 98 249 103 S405 164 527 152 S639 143 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--fine" d="M-12 78 C85 51 165 104 250 117 S414 176 530 159 S643 145 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--fine" d="M-12 100 C92 77 161 123 265 132 S421 180 544 164 S645 145 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue" d="M-12 126 C88 101 174 145 274 145 S440 182 550 166 S650 145 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--slow" d="M-12 147 C87 126 162 158 274 156 S424 183 547 169 S648 148 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--fine" d="M-12 170 C89 157 171 173 263 167 S425 190 549 171 S649 148 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--fine" d="M-12 194 C97 182 162 195 270 179 S427 194 548 174 S650 148 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--blue rivalmap-loader__flow--slow" d="M-12 218 C91 216 174 203 270 190 S425 198 547 176 S649 149 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--amber" d="M-12 90 C95 141 159 125 255 112 S411 169 515 158 S635 146 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--amber rivalmap-loader__flow--slow" d="M-12 159 C84 197 164 167 266 160 S421 187 535 168 S644 147 690 140" />
              <path className="rivalmap-loader__flow rivalmap-loader__flow--amber rivalmap-loader__flow--fine" d="M-12 238 C87 233 166 207 270 189 S430 198 547 176 S651 150 690 140" />
            </g>

            <g className="rivalmap-loader__particles">
              {[
                [28, 52, 2], [72, 122, 3], [106, 203, 2], [142, 78, 4], [173, 168, 2],
                [213, 112, 3], [256, 148, 4], [295, 89, 2], [334, 180, 3], [372, 131, 2],
                [408, 158, 4], [443, 99, 2], [477, 184, 3], [512, 150, 2], [548, 166, 3],
                [585, 142, 2], [618, 151, 3], [650, 143, 2], [95, 235, 3], [354, 60, 2],
              ].map(([cx, cy, r], i) => (
                <circle key={i} cx={cx} cy={cy} r={r} className={i % 5 === 0 ? "rivalmap-loader__particle rivalmap-loader__particle--amber" : "rivalmap-loader__particle"} style={{ animationDelay: String((i % 7) * -0.24) + "s" }} />
              ))}
            </g>

            <g className="rivalmap-loader__scanner">
              <circle cx="690" cy="140" r="48" fill="none" />
              <circle cx="690" cy="140" r="66" fill="none" />
              <path d="M690 32 V248" />
              <path d="M677 140 H703" />
              <rect x="686" y="28" width="8" height="8" rx="1" />
              <rect x="686" y="244" width="8" height="8" rx="1" />
            </g>

            <g className="rivalmap-loader__labels">
              {CATEGORIES.map((category, i) => {
                const y = 25 + i * 39;
                return (
                  <g key={category.label}>
                    <rect className="rivalmap-loader__category-card" x="730" y={y} width="198" height="31" rx="9" />
                    <rect className={category.tone === "amber" ? "rivalmap-loader__category-accent rivalmap-loader__category-accent--amber" : "rivalmap-loader__category-accent"} x="730" y={y + 6} width="3" height="19" rx="1.5" />
                    <circle className={category.tone === "amber" ? "rivalmap-loader__category-dot rivalmap-loader__category-dot--amber" : "rivalmap-loader__category-dot"} cx="750" cy={y + 15.5} r="4" style={{ animationDelay: String(i * 0.16) + "s" }} />
                    <text x="763" y={y + 19} className="rivalmap-loader__category-label">{category.label}</text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <div className="rivalmap-loader__copy">
          <div className="rivalmap-loader__wordmark"><strong>Rival</strong>Map<span>.</span></div>
          <h2 className="rivalmap-loader__title">{title}</h2>
          <p className="rivalmap-loader__subtitle">{subtitle}</p>
          <div className="rivalmap-loader__progress" aria-hidden="true">
            <span />
          </div>
          <div className="rivalmap-loader__status-row">
            <span>Connecting signals</span>
            <span className="rivalmap-loader__status-dot" />
            <span>Mapping the landscape</span>
            <span className="rivalmap-loader__status-dot rivalmap-loader__status-dot--amber" />
            <span>Building context</span>
          </div>
        </div>
      </div>
    </section>
  );
}
