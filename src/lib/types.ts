// ── Canonical Intelligence Schema ─────────────────────────────────────────────
// This is the single source-of-truth type for every intelligence record in
// RivalMap. The structure is intentionally designed to be forward-compatible
// with a real API response. When the API is built, this type should map 1:1
// to the response body of GET /intelligence/{id}.
//
// Do NOT add UI-specific or derived fields here.
// Do NOT flatten company into name+slug at the call site — always use the object.

export type IntelligenceSource = {
  name: string;
  url?: string;
  publishedAt?: string;
};

export type IntelligenceEvidence = {
  id: string;
  text: string;
  sourceUrl: string;
};

export type IntelligenceSignal = {
  id: string;

  // Nested company object — the canonical shape for API compatibility.
  company: {
    name: string;
    slug: string;
  };

  // Pillar = where this signal lives on the competitor page (e.g. "financial")
  // Type  = what kind of event this is (e.g. "M&A", "Leadership")
  // Category = high-level grouping from the developments pipeline
  pillar: string;
  type: string;
  category?: string;

  title: string;
  summary: string;
  implication?: string;
  whyItMatters?: string;

  date: string;
  /** Timestamp when RivalMap first ingested this signal, distinct from its source event date. */
  detectedAt?: string;
  geography?: string;
  businessLine?: string;
  function?: string;

  source?: IntelligenceSource;

  // Future: populated from the evidence pipeline
  evidence?: IntelligenceEvidence[];
};

// ── Filter State ──────────────────────────────────────────────────────────────
export type FilterState = {
  competitor: string[];    // matches company.name
  signal: string[];        // matches type
  geography: string[];
  businessLine: string[];
  function: string[];
  time?: string;           // Optional time filter
};
