import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CompanyProfile, Quote } from '../types';
import { calculateQuoteTotals, formatCurrency } from '../utils/calculations';
import { UNIT_LABELS, normalizeSearchText } from '../utils/labels';
import { ROBOTO_BOLD_BASE64, ROBOTO_REGULAR_BASE64 } from './robotoFonts';

const FONT_FAMILY = 'Roboto';
const PAGE_MARGIN = 16;

type RgbColor = [number, number, number];

const PDF_COLORS = {
  PAPER_BG: [253, 254, 255] as RgbColor,      // #FDFEFF
  GRID_LINE: [212, 228, 244] as RgbColor,     // #D4E4F4
  MARGIN_RED: [230, 138, 138] as RgbColor,    // #E68A8A
  INK_PRIMARY: [0, 36, 109] as RgbColor,      // #00246D
  INK_DARK: [15, 33, 77] as RgbColor,         // #0F214D
  INK_MUTED: [74, 93, 138] as RgbColor,       // #4A5D8A
  BORDER_STRONG: [59, 85, 152] as RgbColor,   // #3B5598
  BORDER_SOFT: [184, 202, 230] as RgbColor,   // #B8CAE6
  TINT_ACTIVE: [228, 235, 250] as RgbColor,   // #E4EBFA
  TINT_SUBTLE: [246, 249, 254] as RgbColor,   // #F6F9FE
  WHITE: [255, 255, 255] as RgbColor,         // #FFFFFF
};

function drawMathNotebookBackground(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
): void {
  doc.setFillColor(...PDF_COLORS.PAPER_BG);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setLineDashPattern([], 0);
  doc.setDrawColor(...PDF_COLORS.GRID_LINE);
  doc.setLineWidth(0.15);

  for (let x = 5; x < pageWidth; x += 5) {
    doc.line(x, 0, x, pageHeight);
  }
  for (let y = 5; y < pageHeight; y += 5) {
    doc.line(0, y, pageWidth, y);
  }

  doc.setDrawColor(...PDF_COLORS.MARGIN_RED);
  doc.setLineWidth(0.4);
  doc.line(10.5, 0, 10.5, pageHeight);
}

function drawDashedLine(
  doc: jsPDF,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  doc.setDrawColor(...PDF_COLORS.BORDER_SOFT);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1.6, 1.2], 0);
  doc.line(x1, y1, x2, y2);
  doc.setLineDashPattern([], 0);
}

export interface ClientSafePdfLine {
  index: number;
  name: string;
  unitLabel: string;
  quantity: number;
  clientUnitPrice: number;
  clientTotal: number;
}

export interface ClientSafePdfTotals {
  materialsSubtotal: number;
  laborSubtotal: number;
  subtotal: number;
  isVatPayer: boolean;
  vatRate: number;
  vatAmount: number;
  total: number;
}

export interface QuotePdfDataSummary {
  materials: ClientSafePdfLine[];
  labor: ClientSafePdfLine[];
  totals: ClientSafePdfTotals;
  issuedDateFormatted: string;
  validUntilFormatted: string;
}

function formatDateRo(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

function formatQuantity(value: number): string {
  if (Number.isInteger(value)) {
    return String(value);
  }
  return new Intl.NumberFormat('ro-RO', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Construiește datele strict destinate clientului pentru PDF.
 * NU include niciodată prețurile de achiziție sau procentele de adaos.
 */
export function buildQuotePdfDataSummary(
  quote: Quote,
  company: CompanyProfile,
): QuotePdfDataSummary {
  const calculated = calculateQuoteTotals(quote.items, {
    isVatPayer: company.isVatPayer,
    vatRate: company.vatRate,
  });

  const materials: ClientSafePdfLine[] = [];
  const labor: ClientSafePdfLine[] = [];

  for (const item of calculated.items) {
    const entry: ClientSafePdfLine = {
      index: 0,
      name: item.name,
      unitLabel: UNIT_LABELS[item.unit],
      quantity: item.quantity,
      clientUnitPrice: item.clientUnitPrice,
      clientTotal: item.clientTotal,
    };

    if (item.category === 'material') {
      entry.index = materials.length + 1;
      materials.push(entry);
    } else {
      entry.index = labor.length + 1;
      labor.push(entry);
    }
  }

  const parsedCreated = new Date(quote.createdAt);
  const issuedDate = Number.isNaN(parsedCreated.getTime()) ? new Date() : parsedCreated;
  const validUntilDate = new Date(issuedDate.getTime());
  validUntilDate.setDate(validUntilDate.getDate() + Math.max(0, quote.validityDays));

  return {
    materials,
    labor,
    totals: {
      materialsSubtotal: calculated.materialsSubtotal,
      laborSubtotal: calculated.laborSubtotal,
      subtotal: calculated.subtotal,
      isVatPayer: calculated.isVatPayer,
      vatRate: calculated.vatRate,
      vatAmount: calculated.vatAmount,
      total: calculated.total,
    },
    issuedDateFormatted: formatDateRo(issuedDate),
    validUntilFormatted: formatDateRo(validUntilDate),
  };
}

/**
 * Generează un nume de fișier sigur pentru descărcare și partajare pe WhatsApp.
 */
export function buildQuotePdfFilename(quote: Quote): string {
  const safeClient = normalizeSearchText(quote.clientName)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const safeNumber = quote.quoteNumber.replace(/[^A-Za-z0-9-]+/g, '-');
  return safeClient ? `Deviz-${safeNumber}-${safeClient}.pdf` : `Deviz-${safeNumber}.pdf`;
}

function registerRobotoFonts(doc: jsPDF): void {
  doc.addFileToVFS('Roboto-Regular.ttf', ROBOTO_REGULAR_BASE64);
  doc.addFont('Roboto-Regular.ttf', FONT_FAMILY, 'normal');

  doc.addFileToVFS('Roboto-Bold.ttf', ROBOTO_BOLD_BASE64);
  doc.addFont('Roboto-Bold.ttf', FONT_FAMILY, 'bold');

  doc.setFont(FONT_FAMILY, 'normal');
}

function getLastTableFinalY(doc: jsPDF, fallbackY: number): number {
  const extended = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return extended.lastAutoTable?.finalY ?? fallbackY;
}

function drawCompanyLogo(
  doc: jsPDF,
  logoDataUrl: string | undefined,
  x: number,
  y: number,
  maxBoxSize: number,
): number {
  if (!logoDataUrl || !logoDataUrl.startsWith('data:image/')) {
    return 0;
  }

  try {
    const format = logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
    const props = doc.getImageProperties(logoDataUrl);
    const ratio =
      props.width && props.height ? props.width / props.height : 1;
    let drawWidth = maxBoxSize;
    let drawHeight = maxBoxSize;

    if (ratio >= 1) {
      drawHeight = maxBoxSize / ratio;
    } else {
      drawWidth = maxBoxSize * ratio;
    }

    doc.addImage(logoDataUrl, format, x, y, drawWidth, drawHeight);
    return drawWidth + 4;
  } catch {
    return 0;
  }
}

export function createQuotePdfDocument(
  quote: Quote,
  company: CompanyProfile,
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  registerRobotoFonts(doc);

  const summary = buildQuotePdfDataSummary(quote, company);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;

  const paintedPages = new Set<number>();
  const ensurePageBackground = () => {
    const currentPage = doc.getCurrentPageInfo().pageNumber;
    if (paintedPages.has(currentPage)) return;
    paintedPages.add(currentPage);
    drawMathNotebookBackground(doc, pageWidth, pageHeight);
  };

  ensurePageBackground();

  let cursorY = 12;

  // Card Antet: Firmă (stânga) + Titlu / Număr ofertă (dreapta)
  const logoOffsetX = company.logoDataUrl ? 22 : 0;
  const companyTextX = PAGE_MARGIN + 4.5 + logoOffsetX;

  let companyLinesCount = 1;
  if (company.cui) companyLinesCount += 1;
  if (company.phone) companyLinesCount += 1;
  if (company.email) companyLinesCount += 1;

  const headerCardHeight = Math.max(29, 10 + companyLinesCount * 4.5);

  doc.setFillColor(...PDF_COLORS.WHITE);
  doc.setDrawColor(...PDF_COLORS.BORDER_STRONG);
  doc.setLineWidth(0.45);
  doc.roundedRect(PAGE_MARGIN, cursorY, contentWidth, headerCardHeight, 3, 3, 'FD');

  if (company.logoDataUrl) {
    drawCompanyLogo(doc, company.logoDataUrl, PAGE_MARGIN + 4.5, cursorY + 5, 18);
  }

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
  doc.text(company.name || 'DevizRapid', companyTextX, cursorY + 9);

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...PDF_COLORS.INK_MUTED);

  let companyMetaY = cursorY + 14;
  if (company.cui) {
    doc.text(`CUI / CIF: ${company.cui}`, companyTextX, companyMetaY);
    companyMetaY += 4.3;
  }
  if (company.phone) {
    doc.text(`Telefon: ${company.phone}`, companyTextX, companyMetaY);
    companyMetaY += 4.3;
  }
  if (company.email) {
    doc.text(`Email: ${company.email}`, companyTextX, companyMetaY);
    companyMetaY += 4.3;
  }

  // Antet: Titlu ofertă, pill număr și metadate (dreapta)
  const rightEdge = pageWidth - PAGE_MARGIN - 4.5;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
  doc.text('OFERTĂ / DEVIZ', rightEdge, cursorY + 8.5, {
    align: 'right',
  });

  const numberLabel = `Nr: ${quote.quoteNumber}`;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(8.8);
  const pillWidth = Math.max(28, doc.getTextWidth(numberLabel) + 7);
  const pillX = rightEdge - pillWidth;
  const pillY = cursorY + 10.6;
  doc.setFillColor(...PDF_COLORS.TINT_ACTIVE);
  doc.setDrawColor(...PDF_COLORS.BORDER_SOFT);
  doc.setLineWidth(0.3);
  doc.roundedRect(pillX, pillY, pillWidth, 5.8, 1.8, 1.8, 'FD');
  doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
  doc.text(numberLabel, rightEdge - 3.5, pillY + 4, { align: 'right' });

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.INK_MUTED);
  doc.text(
    `Data emiterii: ${summary.issuedDateFormatted}`,
    rightEdge,
    cursorY + 20.8,
    { align: 'right' },
  );
  doc.text(
    `Valabilă până la: ${summary.validUntilFormatted} (${quote.validityDays} zile)`,
    rightEdge,
    cursorY + 25,
    { align: 'right' },
  );

  cursorY += headerCardHeight + 6;

  // Card Client
  const addressLines = quote.clientAddress
    ? doc.splitTextToSize(`Adresă lucrare: ${quote.clientAddress}`, contentWidth - 9)
    : [];
  const clientBoxHeight = 19 + addressLines.length * 4.2;

  doc.setFillColor(...PDF_COLORS.WHITE);
  doc.setDrawColor(...PDF_COLORS.BORDER_SOFT);
  doc.setLineWidth(0.4);
  doc.roundedRect(PAGE_MARGIN, cursorY, contentWidth, clientBoxHeight, 2.5, 2.5, 'FD');

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.INK_MUTED);
  doc.text('CLIENT', PAGE_MARGIN + 4.5, cursorY + 5);

  drawDashedLine(
    doc,
    PAGE_MARGIN + 4.5,
    cursorY + 6.8,
    pageWidth - PAGE_MARGIN - 4.5,
    cursorY + 6.8,
  );

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
  doc.text(quote.clientName, PAGE_MARGIN + 4.5, cursorY + 12);

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.INK_DARK);
  doc.text(`Telefon: ${quote.clientPhone}`, PAGE_MARGIN + 4.5, cursorY + 16.5);

  if (addressLines.length > 0) {
    doc.setTextColor(...PDF_COLORS.INK_MUTED);
    doc.text(addressLines, PAGE_MARGIN + 4.5, cursorY + 20.8);
  }

  cursorY += clientBoxHeight + 7;

  const renderCategorySection = (
    title: string,
    subtotalLabel: string,
    rows: ClientSafePdfLine[],
    subtotalValue: number,
    headFill: RgbColor,
    headText: RgbColor,
    headLine: RgbColor,
  ) => {
    if (rows.length === 0) return;

    if (cursorY > pageHeight - 45) {
      doc.addPage();
      ensurePageBackground();
      cursorY = 16;
    }

    doc.setFont(FONT_FAMILY, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
    doc.text(title, PAGE_MARGIN, cursorY);
    cursorY += 2.5;

    if (quote.hideUnitPrices) {
      const body = rows.map((row) => [
        String(row.index),
        row.name,
        row.unitLabel,
        formatQuantity(row.quantity),
      ]);

      body.push([
        '',
        subtotalLabel,
        '',
        formatCurrency(subtotalValue),
      ]);

      autoTable(doc, {
        startY: cursorY,
        margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
        head: [['Nr.', 'Denumire', 'U.M.', 'Cant. / Total']],
        body,
        theme: 'grid',
        willDrawPage: () => ensurePageBackground(),
        styles: {
          font: FONT_FAMILY,
          fontSize: 9,
          fillColor: PDF_COLORS.WHITE,
          textColor: PDF_COLORS.INK_DARK,
          cellPadding: 2.8,
          lineColor: PDF_COLORS.BORDER_SOFT,
          lineWidth: 0.25,
        },
        headStyles: {
          font: FONT_FAMILY,
          fontStyle: 'bold',
          fillColor: headFill,
          textColor: headText,
          lineColor: headLine,
          lineWidth: 0.25,
          fontSize: 9,
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 12 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 18 },
          3: { halign: 'right', cellWidth: 38 },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.row.index === body.length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = PDF_COLORS.TINT_SUBTLE;
            data.cell.styles.textColor = PDF_COLORS.INK_PRIMARY;
          }
        },
      });
    } else {
      const body = rows.map((row) => [
        String(row.index),
        row.name,
        row.unitLabel,
        formatQuantity(row.quantity),
        formatCurrency(row.clientUnitPrice),
        formatCurrency(row.clientTotal),
      ]);

      body.push([
        '',
        subtotalLabel,
        '',
        '',
        '',
        formatCurrency(subtotalValue),
      ]);

      autoTable(doc, {
        startY: cursorY,
        margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
        head: [['Nr.', 'Denumire', 'U.M.', 'Cant.', 'Preț unitar', 'Total']],
        body,
        theme: 'grid',
        willDrawPage: () => ensurePageBackground(),
        styles: {
          font: FONT_FAMILY,
          fontSize: 8.8,
          fillColor: PDF_COLORS.WHITE,
          textColor: PDF_COLORS.INK_DARK,
          cellPadding: 2.6,
          lineColor: PDF_COLORS.BORDER_SOFT,
          lineWidth: 0.25,
        },
        headStyles: {
          font: FONT_FAMILY,
          fontStyle: 'bold',
          fillColor: headFill,
          textColor: headText,
          lineColor: headLine,
          lineWidth: 0.25,
          fontSize: 8.8,
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 11 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 15 },
          3: { halign: 'right', cellWidth: 16 },
          4: { halign: 'right', cellWidth: 30 },
          5: { halign: 'right', cellWidth: 32 },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.row.index === body.length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = PDF_COLORS.TINT_SUBTLE;
            data.cell.styles.textColor = PDF_COLORS.INK_PRIMARY;
          }
        },
      });
    }

    cursorY = getLastTableFinalY(doc, cursorY + 20) + 7;
  };

  renderCategorySection(
    '1. Materiale',
    'Subtotal Materiale',
    summary.materials,
    summary.totals.materialsSubtotal,
    PDF_COLORS.INK_PRIMARY,
    PDF_COLORS.WHITE,
    PDF_COLORS.INK_PRIMARY,
  );

  renderCategorySection(
    '2. Manoperă',
    'Subtotal Manoperă',
    summary.labor,
    summary.totals.laborSubtotal,
    PDF_COLORS.TINT_ACTIVE,
    PDF_COLORS.INK_PRIMARY,
    PDF_COLORS.BORDER_STRONG,
  );

  // Bloc Totaluri
  const totalsCardHeight = summary.totals.isVatPayer ? 29.5 : 16.5;
  const totalsBlockHeight = totalsCardHeight + 14;
  if (cursorY + totalsBlockHeight > pageHeight - 25) {
    doc.addPage();
    ensurePageBackground();
    cursorY = 16;
  }

  const boxWidth = 88;
  const boxX = pageWidth - PAGE_MARGIN - boxWidth;

  doc.setFillColor(...PDF_COLORS.WHITE);
  doc.setDrawColor(...PDF_COLORS.BORDER_STRONG);
  doc.setLineWidth(0.45);
  doc.roundedRect(boxX, cursorY, boxWidth, totalsCardHeight, 2.5, 2.5, 'FD');

  let rowY = cursorY + 6;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.INK_MUTED);

  doc.text('Total Materiale:', boxX + 4.5, rowY);
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
  doc.text(formatCurrency(summary.totals.materialsSubtotal), boxX + boxWidth - 4.5, rowY, {
    align: 'right',
  });
  rowY += 6;

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setTextColor(...PDF_COLORS.INK_MUTED);
  doc.text('Total Manoperă:', boxX + 4.5, rowY);
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
  doc.text(formatCurrency(summary.totals.laborSubtotal), boxX + boxWidth - 4.5, rowY, {
    align: 'right',
  });

  if (summary.totals.isVatPayer) {
    rowY += 6.5;
    drawDashedLine(doc, boxX + 4.5, rowY - 3.8, boxX + boxWidth - 4.5, rowY - 3.8);

    doc.setFont(FONT_FAMILY, 'normal');
    doc.setTextColor(...PDF_COLORS.INK_MUTED);
    doc.text('Subtotal fără TVA:', boxX + 4.5, rowY);
    doc.setFont(FONT_FAMILY, 'bold');
    doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
    doc.text(formatCurrency(summary.totals.subtotal), boxX + boxWidth - 4.5, rowY, {
      align: 'right',
    });

    rowY += 6;
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setTextColor(...PDF_COLORS.INK_MUTED);
    doc.text(`TVA (${summary.totals.vatRate}%):`, boxX + 4.5, rowY);
    doc.setFont(FONT_FAMILY, 'bold');
    doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
    doc.text(formatCurrency(summary.totals.vatAmount), boxX + boxWidth - 4.5, rowY, {
      align: 'right',
    });
  }

  const grandTotalY = cursorY + totalsCardHeight + 2.5;
  doc.setFillColor(...PDF_COLORS.INK_PRIMARY);
  doc.setDrawColor(...PDF_COLORS.INK_PRIMARY);
  doc.roundedRect(boxX, grandTotalY, boxWidth, 12.5, 2.5, 2.5, 'F');

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.WHITE);
  doc.text(
    summary.totals.isVatPayer ? 'TOTAL (TVA inclus)' : 'TOTAL DE PLATĂ',
    boxX + 4.5,
    grandTotalY + 7.8,
  );
  doc.setFontSize(11.5);
  doc.setTextColor(...PDF_COLORS.WHITE);
  doc.text(formatCurrency(summary.totals.total), boxX + boxWidth - 4.5, grandTotalY + 7.8, {
    align: 'right',
  });

  if (!summary.totals.isVatPayer) {
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...PDF_COLORS.INK_MUTED);
    doc.text(
      'Emitent neplătitor de TVA.',
      boxX + boxWidth,
      grandTotalY + 17,
      { align: 'right' },
    );
  }

  cursorY = grandTotalY + (summary.totals.isVatPayer ? 18 : 22);

  // Condiții de plată și observații (card alb cu bordură punctată)
  const termsText = quote.terms.trim() || company.defaultTerms.trim();
  const notesText = quote.notes.trim();

  if (termsText || notesText) {
    const termsLines = termsText
      ? doc.splitTextToSize(termsText, contentWidth - 9)
      : [];
    const notesLines = notesText
      ? doc.splitTextToSize(notesText, contentWidth - 9)
      : [];
    const boxHeight =
      7 +
      (termsLines.length ? 4.8 + termsLines.length * 4.4 : 0) +
      (termsLines.length && notesLines.length ? 3.5 : 0) +
      (notesLines.length ? 4.8 + notesLines.length * 4.4 : 0);

    if (cursorY + boxHeight > pageHeight - 18) {
      doc.addPage();
      ensurePageBackground();
      cursorY = 16;
    }

    doc.setFillColor(...PDF_COLORS.WHITE);
    doc.setDrawColor(...PDF_COLORS.BORDER_SOFT);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([1.8, 1.2], 0);
    doc.roundedRect(PAGE_MARGIN, cursorY, contentWidth, boxHeight, 2.5, 2.5, 'FD');
    doc.setLineDashPattern([], 0);

    let textY = cursorY + 6;
    if (termsLines.length > 0) {
      doc.setFont(FONT_FAMILY, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
      doc.text('Condiții de plată și valabilitate:', PAGE_MARGIN + 4.5, textY);
      textY += 4.5;

      doc.setFont(FONT_FAMILY, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...PDF_COLORS.INK_MUTED);
      doc.text(termsLines, PAGE_MARGIN + 4.5, textY);
      textY += termsLines.length * 4.4 + 3.5;
    }

    if (notesLines.length > 0) {
      doc.setFont(FONT_FAMILY, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...PDF_COLORS.INK_PRIMARY);
      doc.text('Observații:', PAGE_MARGIN + 4.5, textY);
      textY += 4.5;

      doc.setFont(FONT_FAMILY, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...PDF_COLORS.INK_MUTED);
      doc.text(notesLines, PAGE_MARGIN + 4.5, textY);
    }
  }

  // Subsol pe fiecare pagină
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawDashedLine(
      doc,
      PAGE_MARGIN,
      pageHeight - 13,
      pageWidth - PAGE_MARGIN,
      pageHeight - 13,
    );
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...PDF_COLORS.INK_MUTED);
    doc.text(
      `Document generat cu DevizRapid • ${quote.quoteNumber}`,
      PAGE_MARGIN,
      pageHeight - 8,
    );
    doc.text(
      `Pagina ${page} din ${pageCount}`,
      pageWidth - PAGE_MARGIN,
      pageHeight - 8,
      { align: 'right' },
    );
  }

  return doc;
}

export function generateQuotePdfBlob(
  quote: Quote,
  company: CompanyProfile,
): { blob: Blob; filename: string } {
  const doc = createQuotePdfDocument(quote, company);
  const blob = doc.output('blob');
  const filename = buildQuotePdfFilename(quote);
  return { blob, filename };
}
