"use client";

export interface PdfReport {
  title: string;
  subtitle?: string;
  meta: [string, string][];
  notice?: string;
  summary?: [string, string][];
  head: string[];
  body: (string | number)[][];
  filename: string;
}

/**
 * Builds a branded PDF in the browser with jsPDF + autoTable (loaded on demand).
 * Note: the built-in PDF fonts have no rupee glyph, so amounts use "Rs".
 */
export async function exportPdf(report: PdfReport): Promise<void> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const landscape = report.head.length > 6;
  const doc = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  // Header band
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, pageWidth, 64, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("AgriSense AI", margin, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Smarter Markets. Safer Harvests. Better Decisions.", margin, 46);
  doc.text(`Generated ${new Date().toLocaleString("en-IN")}`, pageWidth - margin, 30, { align: "right" });

  let y = 92;
  doc.setTextColor(25, 45, 35);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(report.title, margin, y);
  y += 16;
  if (report.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90, 100, 95);
    doc.text(report.subtitle, margin, y);
    y += 14;
  }

  doc.setFontSize(9);
  doc.setTextColor(60, 70, 65);
  for (const [k, v] of report.meta) {
    doc.setFont("helvetica", "bold");
    doc.text(`${k}:`, margin, y);
    doc.setFont("helvetica", "normal");
    doc.text(v, margin + 90, y);
    y += 13;
  }

  if (report.notice) {
    y += 4;
    const lines = doc.splitTextToSize(report.notice, pageWidth - margin * 2 - 16) as string[];
    const h = lines.length * 11 + 12;
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(margin, y, pageWidth - margin * 2, h, 4, 4, "FD");
    doc.setTextColor(120, 53, 15);
    doc.text(lines, margin + 8, y + 14);
    y += h + 10;
  }

  if (report.summary?.length) {
    autoTable(doc, {
      startY: y + 4,
      head: [["Metric", "Value"]],
      body: report.summary,
      theme: "grid",
      margin: { left: margin, right: margin },
      tableWidth: 300,
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: [220, 239, 226], textColor: [20, 83, 45] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  autoTable(doc, {
    startY: y + 4,
    head: [report.head],
    body: report.body.map((r) => r.map((c) => (typeof c === "number" ? c.toLocaleString("en-IN") : c))),
    margin: { left: margin, right: margin },
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [21, 128, 61], textColor: 255 },
    alternateRowStyles: { fillColor: [244, 250, 246] },
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(130, 140, 135);
    const h = doc.internal.pageSize.getHeight();
    doc.text("Decision support only. Verify prices with your local mandi before trading.", margin, h - 20);
    doc.text(`Page ${i} of ${pages}`, pageWidth - margin, h - 20, { align: "right" });
  }

  doc.save(report.filename);
}
