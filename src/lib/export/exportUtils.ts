// ── RivalMap PDF Report Engine ────────────────────────────────────────────────
// Beautiful branded PDFs for section and full-page exports.
// Uses jsPDF + jsPDF-autotable for precise layout.
//
// Design tokens
//   Primary purple : #6C3FF5
//   Teal accent    : #1BCFB4
//   Coral accent   : #FE9496
//   Dark text      : #1A1A2E
//   Body text      : #374151
//   Muted          : #6B7280
//   Border         : #E5E7EB
//   Page bg        : #FFFFFF

import type { Competitor } from "@/lib/competitors/types";
import type {
  CompetitorIntelligence,
  GovernanceIntelligence,
  GovernancePerson,
  GovernanceShareholder,
} from "@/lib/intelligence/types";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type RGB = [number, number, number];

const PURPLE: RGB  = [108, 63, 245];
const TEAL: RGB    = [27, 207, 180];
const CORAL: RGB   = [254, 148, 150];
const DARK: RGB    = [26, 26, 46];
const BODY: RGB    = [55, 65, 81];
const MUTED: RGB   = [107, 114, 128];
const BORDER: RGB  = [229, 231, 235];
const WHITE: RGB   = [255, 255, 255];
const SURFACE: RGB = [249, 250, 251];

const MARGIN   = 15;
const PAGE_W   = 210; // A4 mm
const PAGE_H   = 297;
const CONTENT_W = PAGE_W - MARGIN * 2;

function todayStr() {
  return new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
function todayISO() {
  return new Date().toISOString().split("T")[0];
}

// ─────────────────────────────────────────────────────────────────────────────
// jsPDF lazy loader (client-only)
// ─────────────────────────────────────────────────────────────────────────────

async function loadJsPDF() {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  // jspdf-autotable patches the jsPDF prototype on import
  void autoTableMod;
  return jsPDF;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared page chrome helpers
// ─────────────────────────────────────────────────────────────────────────────

function drawPageHeader(doc: any, title: string, subtitle: string) {
  // Purple header bar
  doc.setFillColor(...PURPLE);
  doc.rect(0, 0, PAGE_W, 28, "F");

  // Thin teal accent line under header
  doc.setFillColor(...TEAL);
  doc.rect(0, 28, PAGE_W, 1.2, "F");

  // Logo wordmark
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...WHITE);
  doc.text("RivalMap", MARGIN, 11);

  // Divider dot
  doc.setTextColor(180, 150, 255);
  doc.text("·", MARGIN + 30, 11);

  // Page title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...WHITE);
  doc.text(title, MARGIN + 36, 11);

  // Subtitle line
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(200, 185, 255);
  doc.text(subtitle, MARGIN, 20);

  // Date top-right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(200, 185, 255);
  doc.text(todayStr(), PAGE_W - MARGIN, 20, { align: "right" });
}

function drawPageFooter(doc: any, pageNum: number, totalPages: number, watermark: string) {
  const y = PAGE_H - 10;

  // Footer bar
  doc.setFillColor(...SURFACE);
  doc.rect(0, PAGE_H - 14, PAGE_W, 14, "F");

  // Border top
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);

  // Left: watermark / classification
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text(watermark, MARGIN, y);

  // Center: page number
  doc.setFont("helvetica", "normal");
  doc.text(`Page ${pageNum} of ${totalPages}`, PAGE_W / 2, y, { align: "center" });

  // Right: branding
  doc.setTextColor(...PURPLE);
  doc.setFont("helvetica", "bold");
  doc.text("rivalmap.io", PAGE_W - MARGIN, y, { align: "right" });
}

function addAllFooters(doc: any, watermark: string) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    drawPageFooter(doc, i, total, watermark);
  }
}

// Section divider
function drawSectionDivider(doc: any, y: number, label: string): number {
  doc.setFillColor(...PURPLE);
  doc.rect(MARGIN, y, 3, 6, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text(label, MARGIN + 6, y + 5);

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN + 6 + doc.getTextWidth(label) + 3, y + 3.5, PAGE_W - MARGIN, y + 3.5);

  return y + 12;
}

// Metric card row
function drawKpiRow(doc: any, y: number, kpis: { label: string; value: string; color?: RGB }[]): number {
  const cardW = CONTENT_W / kpis.length;
  kpis.forEach((kpi, i) => {
    const x = MARGIN + i * cardW;
    const accentColor = kpi.color ?? PURPLE;

    // Card background
    doc.setFillColor(...SURFACE);
    doc.roundedRect(x + 1, y, cardW - 2, 18, 2, 2, "F");

    // Left accent strip
    doc.setFillColor(...accentColor);
    doc.roundedRect(x + 1, y, 2.5, 18, 1, 1, "F");

    // Value
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...DARK);
    doc.text(kpi.value, x + 8, y + 8);

    // Label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(kpi.label, x + 8, y + 14.5);
  });
  return y + 22;
}

// ─────────────────────────────────────────────────────────────────────────────
// autoTable wrapper that respects our theme
// ─────────────────────────────────────────────────────────────────────────────

function themedTable(
  doc: any,
  startY: number,
  head: string[][],
  body: string[][],
  columnStyles?: Record<number, { cellWidth?: number; halign?: string }>
): number {
  (doc as any).autoTable({
    startY,
    margin: { left: MARGIN, right: MARGIN },
    head,
    body,
    columnStyles,
    headStyles: {
      fillColor: PURPLE,
      textColor: WHITE,
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: 3,
    },
    alternateRowStyles: {
      fillColor: SURFACE,
    },
    bodyStyles: {
      textColor: BODY,
      fontSize: 8,
      cellPadding: { top: 3, bottom: 3, left: 3, right: 3 },
    },
    tableLineColor: BORDER,
    tableLineWidth: 0.2,
    styles: { overflow: "linebreak", lineColor: BORDER, lineWidth: 0.2 },
    didDrawCell: (data: any) => {
      // highlight the first column (name) slightly
      if (data.column.index === 0 && data.section === "body") {
        doc.setFont("helvetica", "bold");
      }
    },
  });
  return (doc as any).lastAutoTable.finalY + 6;
}

// ─────────────────────────────────────────────────────────────────────────────
// Coverage badge row (shows which sections have data)
// ─────────────────────────────────────────────────────────────────────────────

function drawCoverageBadges(
  doc: any,
  y: number,
  sections: { label: string; status: "available" | "pending" | "not_configured" }[]
): number {
  const colors: Record<string, RGB> = {
    available:      TEAL,
    pending:        [251, 191, 36],
    not_configured: [156, 163, 175],
  };
  const labels: Record<string, string> = {
    available: "✓",
    pending:   "~",
    not_configured: "—",
  };

  let x = MARGIN;
  sections.forEach(s => {
    const color = colors[s.status];
    const icon  = labels[s.status];
    const text  = `${icon} ${s.label}`;
    const w     = doc.getTextWidth(text) + 8;

    doc.setFillColor(...color);
    doc.setGlobalAlpha?.(0.12);
    doc.roundedRect(x, y, w, 7, 2, 2, "F");
    doc.setGlobalAlpha?.(1);

    doc.setFillColor(...color);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...color);
    doc.text(text, x + 4, y + 5);

    x += w + 3;
  });
  return y + 11;
}

// ─────────────────────────────────────────────────────────────────────────────
// Cover page
// ─────────────────────────────────────────────────────────────────────────────

function drawCoverPage(
  doc: any,
  competitor: Competitor,
  intelligence: CompetitorIntelligence,
  reportTitle: string
) {
  // Full-page gradient-ish header block
  doc.setFillColor(...DARK);
  doc.rect(0, 0, PAGE_W, 90, "F");

  // Teal accent bar
  doc.setFillColor(...TEAL);
  doc.rect(0, 90, PAGE_W, 3, "F");

  // Purple side strip
  doc.setFillColor(...PURPLE);
  doc.rect(0, 0, 6, 90, "F");

  // RivalMap wordmark
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...TEAL);
  doc.text("RivalMap Intelligence", 14, 16);

  // Report type label
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(160, 160, 200);
  doc.text("Competitive Intelligence Report", 14, 24);

  // Report title — BIG
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...WHITE);
  doc.text(competitor.name, 14, 52);

  // Section label beneath name
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(180, 180, 220);
  doc.text(reportTitle, 14, 62);

  // Domain
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(140, 140, 180);
  doc.text(competitor.domain, 14, 72);

  // Date badge top-right
  doc.setFillColor(...PURPLE);
  doc.roundedRect(PAGE_W - 55, 8, 40, 14, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...WHITE);
  doc.text(todayStr(), PAGE_W - 35, 17, { align: "center" });

  // Mock data warning if applicable
  if (intelligence.isMock) {
    doc.setFillColor(...CORAL);
    doc.roundedRect(PAGE_W - 55, 26, 40, 9, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...WHITE);
    doc.text("⚠ Demo Data", PAGE_W - 35, 32, { align: "center" });
  }

  // ── Metadata section ──────────────────────────────────────────────────────
  let y = 105;

  // Competitor quick-stats
  const kpis = [
    { label: "Revenue",   value: competitor.revenue ?? "N/A",   color: TEAL   as RGB },
    { label: "Employees", value: competitor.employees ?? "N/A", color: PURPLE as RGB },
    { label: "Growth",    value: competitor.growth ?? "N/A",    color: CORAL  as RGB },
    { label: "Status",    value: competitor.status,             color: MUTED  as RGB },
  ];
  y = drawKpiRow(doc, y, kpis);

  // Description
  y += 4;
  if (competitor.description) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    const lines = doc.splitTextToSize(competitor.description, CONTENT_W);
    doc.text(lines, MARGIN, y);
    y += lines.length * 5 + 6;
  }

  // Core business tags
  if (competitor.coreBusiness?.length) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...DARK);
    doc.text("Core Business:", MARGIN, y);
    let x = MARGIN + 30;
    competitor.coreBusiness.forEach(tag => {
      const w = doc.getTextWidth(tag) + 6;
      doc.setFillColor(230, 220, 255);
      doc.roundedRect(x, y - 4.5, w, 7, 2, 2, "F");
      doc.setTextColor(...PURPLE);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text(tag, x + 3, y);
      x += w + 3;
    });
    y += 10;
  }

  // Intelligence coverage
  y += 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...DARK);
  doc.text("Intelligence Coverage:", MARGIN, y);
  y += 6;
  type BadgeStatus = "available" | "pending" | "not_configured";
  const toBS = (s: string): BadgeStatus =>
    s === "available" ? "available" : s === "pending" ? "pending" : "not_configured";
  y = drawCoverageBadges(doc, y, [
    { label: "Governance", status: toBS(intelligence.sectionStatus.governance) },
    { label: "News",       status: toBS(intelligence.sectionStatus.news) },
    { label: "LinkedIn",   status: toBS(intelligence.sectionStatus.linkedin) },
  ]);

  // Prepared by
  y += 8;
  doc.setFillColor(...SURFACE);
  doc.roundedRect(MARGIN, y, CONTENT_W, 20, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...DARK);
  doc.text("Prepared by:", MARGIN + 6, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...BODY);
  doc.text("Hinda Gharbi · CEO / Executive  —  Bureau Veritas Intelligence Platform", MARGIN + 6, y + 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(`Exported: ${new Date().toLocaleString()}`, PAGE_W - MARGIN - 6, y + 14, { align: "right" });
}

// ─────────────────────────────────────────────────────────────────────────────
// Governance section renderer
// ─────────────────────────────────────────────────────────────────────────────

function renderGovernanceSection(doc: any, gov: GovernanceIntelligence, competitorName: string) {
  doc.addPage();
  drawPageHeader(doc, `${competitorName} — Governance`, "Board · Executives · Shareholders");

  let y = 36;

  // ── Metrics strip ──────────────────────────────────────────────────────────
  y = drawKpiRow(doc, y, [
    { label: "Board Members",  value: String(gov.boardMembers.length),  color: PURPLE },
    { label: "Executives",     value: String(gov.executives.length),    color: TEAL },
    { label: "C-Suite",        value: String(gov.metrics.csuiteCount),  color: CORAL },
    { label: "Largest SH",     value: gov.metrics.largestShareholder.length > 20 ? gov.metrics.largestShareholder.slice(0, 18) + "…" : gov.metrics.largestShareholder, color: MUTED },
  ]);

  // ── Board of Directors ──────────────────────────────────────────────────────
  y = drawSectionDivider(doc, y, "Board of Directors");
  y = themedTable(
    doc, y,
    [["Name", "Role", "Type", "Since", "Profile URL"]],
    gov.boardMembers.map(m => [
      m.name,
      m.role,
      m.subRole ?? "—",
      m.since ?? "—",
      m.profileUrl ? m.profileUrl.replace("https://", "").slice(0, 40) : "—",
    ]),
    {
      0: { cellWidth: 42 },
      1: { cellWidth: 52 },
      2: { cellWidth: 22 },
      3: { cellWidth: 16 },
      4: { cellWidth: 48 },
    }
  );

  // ── Executive Committee ────────────────────────────────────────────────────
  if (y + 30 > PAGE_H - 30) { doc.addPage(); drawPageHeader(doc, `${competitorName} — Governance`, "Executive Committee"); y = 36; }
  y = drawSectionDivider(doc, y, "Executive Committee");
  y = themedTable(
    doc, y,
    [["Name", "Title / Role", "Since"]],
    gov.executives.map(m => [m.name, m.role, m.since ?? "—"]),
    { 0: { cellWidth: 50 }, 1: { cellWidth: 110 }, 2: { cellWidth: 20 } }
  );

  // ── Shareholders ───────────────────────────────────────────────────────────
  if (gov.shareholders.length > 0) {
    if (y + 30 > PAGE_H - 30) { doc.addPage(); drawPageHeader(doc, `${competitorName} — Governance`, "Shareholders"); y = 36; }
    y = drawSectionDivider(doc, y, "Significant Shareholders");

    // Bar chart — simple horizontal bars
    gov.shareholders.forEach((s, i) => {
      const barMax = 120;
      const barW   = (s.percentage / 20) * barMax; // 20% = full width
      const barX   = MARGIN + 60;
      const rowY   = y + i * 10;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...BODY);
      doc.text(s.name.length > 32 ? s.name.slice(0, 30) + "…" : s.name, MARGIN, rowY + 5);

      doc.setFillColor(230, 220, 255);
      doc.roundedRect(barX, rowY + 1, barMax, 5, 1, 1, "F");

      doc.setFillColor(...PURPLE);
      doc.roundedRect(barX, rowY + 1, Math.min(barW, barMax), 5, 1, 1, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...DARK);
      doc.text(`${s.percentage}%`, barX + barMax + 3, rowY + 5.5);

      if (s.asOfDate) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(...MUTED);
        doc.text(`As of ${s.asOfDate}`, barX + barMax + 18, rowY + 5.5);
      }
    });
    y += gov.shareholders.length * 10 + 6;

    // Source note
    const src = gov.shareholders[0]?.source;
    if (src?.url) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(6.5);
      doc.setTextColor(...MUTED);
      doc.text(`Source: ${src.url}`, MARGIN, y);
      y += 6;
    }
  }

  return y;
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Export full competitor report as PDF
// ─────────────────────────────────────────────────────────────────────────────

export async function exportCompetitorReportAsPDF(
  competitor: Competitor,
  intelligence: CompetitorIntelligence
): Promise<void> {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // ── Page 1: Cover ──────────────────────────────────────────────────────────
  drawCoverPage(doc, competitor, intelligence, "Full Competitive Intelligence Report");

  // ── Governance ─────────────────────────────────────────────────────────────
  if (intelligence.governance) {
    renderGovernanceSection(doc, intelligence.governance, competitor.name);
  }

  // ── Signals overview ───────────────────────────────────────────────────────
  if (intelligence.signals.length > 0) {
    doc.addPage();
    drawPageHeader(doc, `${competitor.name} — Intelligence Signals`, "All scraped intelligence signals");

    let y = 36;
    y = drawSectionDivider(doc, y, "Intelligence Signals");
    themedTable(
      doc, y,
      [["Date", "Type", "Title", "Summary"]],
      intelligence.signals.map(s => [
        s.date ?? "—",
        s.type,
        s.title,
        (s.summary ?? "").slice(0, 80) + ((s.summary?.length ?? 0) > 80 ? "…" : ""),
      ]),
      {
        0: { cellWidth: 20 },
        1: { cellWidth: 22 },
        2: { cellWidth: 50 },
        3: { cellWidth: 88 },
      }
    );
  }

  // ── Footers ────────────────────────────────────────────────────────────────
  const watermark = intelligence.isMock
    ? "⚠ Demo/Mock Data — For internal review only"
    : "Confidential — Bureau Veritas Internal Use Only";
  addAllFooters(doc, watermark);

  doc.save(`rivalmap-${slugify(competitor.name)}-full-report-${todayISO()}.pdf`);
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC: Export a single section as PDF
// ─────────────────────────────────────────────────────────────────────────────

export async function exportSectionAsPDF(
  sectionType: string,
  sectionLabel: string,
  data: unknown,
  competitor: Competitor,
  isMock: boolean
): Promise<void> {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  drawPageHeader(doc, `${competitor.name} — ${sectionLabel}`, `Section Export · ${sectionType}`);

  let y = 36;

  // Mini cover info
  const kpis: { label: string; value: string; color: RGB }[] = [
    { label: "Competitor", value: competitor.name,                color: PURPLE },
    { label: "Section",    value: sectionLabel,                   color: TEAL },
    { label: "Revenue",    value: competitor.revenue ?? "N/A",    color: CORAL },
    { label: "Employees",  value: competitor.employees ?? "N/A",  color: MUTED },
  ];
  y = drawKpiRow(doc, y, kpis);

  // Governance section
  if (sectionType === "governance" && data && typeof data === "object") {
    const gov = data as GovernanceIntelligence;
    y = drawSectionDivider(doc, y, "Board of Directors");
    y = themedTable(
      doc, y,
      [["Name", "Role", "Type", "Since"]],
      gov.boardMembers.map(m => [m.name, m.role, m.subRole ?? "—", m.since ?? "—"]),
      { 0: { cellWidth: 50 }, 1: { cellWidth: 70 }, 2: { cellWidth: 30 }, 3: { cellWidth: 30 } }
    );

    if (y + 20 > PAGE_H - 20) { doc.addPage(); drawPageHeader(doc, `${competitor.name} — ${sectionLabel}`, "Executives"); y = 36; }
    y = drawSectionDivider(doc, y, "Executive Committee");
    y = themedTable(
      doc, y,
      [["Name", "Role"]],
      gov.executives.map(m => [m.name, m.role]),
      { 0: { cellWidth: 60 }, 1: { cellWidth: 120 } }
    );

    if (gov.shareholders.length > 0) {
      if (y + 20 > PAGE_H - 20) { doc.addPage(); drawPageHeader(doc, `${competitor.name} — ${sectionLabel}`, "Shareholders"); y = 36; }
      y = drawSectionDivider(doc, y, "Shareholders");
      themedTable(
        doc, y,
        [["Shareholder", "% Held", "As Of"]],
        gov.shareholders.map(s => [s.name, `${s.percentage}%`, s.asOfDate ?? "—"]),
        { 0: { cellWidth: 100 }, 1: { cellWidth: 25 }, 2: { cellWidth: 55 } }
      );
    }
  } else {
    // Generic data dump as pretty table
    y = drawSectionDivider(doc, y, sectionLabel);
    if (Array.isArray(data) && data.length > 0) {
      const keys = Object.keys((data as Record<string, unknown>[])[0]);
      themedTable(
        doc, y,
        [keys.map(k => k.charAt(0).toUpperCase() + k.slice(1))],
        (data as Record<string, unknown>[]).map(row =>
          keys.map(k => String((row as Record<string, unknown>)[k] ?? "—"))
        )
      );
    } else {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text("No data available for this section yet.", MARGIN, y + 8);
    }
  }

  const watermark = isMock
    ? "⚠ Demo/Mock Data — For internal review only"
    : "Confidential — Bureau Veritas Internal Use Only";
  addAllFooters(doc, watermark);

  doc.save(`rivalmap-${slugify(competitor.name)}-${sectionType}-${todayISO()}.pdf`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Keep old CSV helpers intact (used by GovernanceSection inline buttons)
// ─────────────────────────────────────────────────────────────────────────────

function escapeCSVCell(value: string | number | undefined | null): string {
  const str = value == null ? "" : String(value);
  return `"${str.replace(/"/g, '""').replace(/\n/g, " ")}"`;
}
function buildCSV(columns: { key: string; label: string }[], rows: Record<string, string | number | undefined>[]): string {
  const header = columns.map(c => escapeCSVCell(c.label)).join(",");
  const body = rows.map(row => columns.map(c => escapeCSVCell(row[c.key])).join(","));
  return [header, ...body].join("\r\n");
}
function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}
function todayStrISO() { return new Date().toISOString().split("T")[0]; }

export function exportBoardAsCSV(members: GovernancePerson[], competitorName: string): void {
  const slug = slugify(competitorName);
  const cols = [
    { key: "name", label: "Name" }, { key: "role", label: "Role" },
    { key: "subRole", label: "Type" }, { key: "since", label: "Since" },
    { key: "nationality", label: "Nationality" }, { key: "sourceTitle", label: "Source" },
  ];
  const rows = members.map(m => ({ name: m.name, role: m.role, subRole: m.subRole ?? "", since: m.since ?? "", nationality: m.nationality ?? "", sourceTitle: m.source.title }));
  triggerDownload(buildCSV(cols, rows), `rivalmap-${slug}-board-${todayStrISO()}.csv`, "text/csv;charset=utf-8;");
}

export function exportExecutivesAsCSV(members: GovernancePerson[], competitorName: string): void {
  const slug = slugify(competitorName);
  const cols = [{ key: "name", label: "Name" }, { key: "role", label: "Title" }, { key: "since", label: "Since" }, { key: "sourceTitle", label: "Source" }];
  const rows = members.map(m => ({ name: m.name, role: m.role, since: m.since ?? "", sourceTitle: m.source.title }));
  triggerDownload(buildCSV(cols, rows), `rivalmap-${slug}-executives-${todayStrISO()}.csv`, "text/csv;charset=utf-8;");
}

export function exportShareholdersAsCSV(shareholders: GovernanceShareholder[], competitorName: string): void {
  const slug = slugify(competitorName);
  const cols = [{ key: "name", label: "Shareholder" }, { key: "pct", label: "% Held" }, { key: "prevPct", label: "Previous %" }, { key: "asOfDate", label: "As Of" }, { key: "sourceTitle", label: "Source" }];
  const rows = shareholders.map(s => ({ name: s.name, pct: s.percentage, prevPct: s.previousPercentage ?? "", asOfDate: s.asOfDate ?? "", sourceTitle: s.source.title }));
  triggerDownload(buildCSV(cols, rows), `rivalmap-${slug}-shareholders-${todayStrISO()}.csv`, "text/csv;charset=utf-8;");
}

// Legacy JSON export (kept for any backward compat)
export function exportSectionAsJSON(sectionType: string, data: unknown, competitorName: string): void {
  const slug = slugify(competitorName);
  triggerDownload(JSON.stringify({ competitorName, sectionType, exportedAt: new Date().toISOString(), data }, null, 2), `rivalmap-${slug}-${sectionType}-${todayStrISO()}.json`, "application/json");
}

export function exportCompetitorReport(competitor: Competitor, intelligence: CompetitorIntelligence): void {
  // Now redirects to the PDF version
  void exportCompetitorReportAsPDF(competitor, intelligence);
}
