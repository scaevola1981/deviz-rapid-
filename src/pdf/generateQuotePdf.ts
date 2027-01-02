import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CompanyProfile, Quote } from '../types';
import { calculateQuoteTotals, formatCurrency } from '../utils/calculations';
import { UNIT_LABELS, normalizeSearchText } from '../utils/labels';
import { ROBOTO_BOLD_BASE64, ROBOTO_REGULAR_BASE64 } from './robotoFonts';

const FONT_FAMILY = 'Roboto';
const PAGE_MARGIN = 15;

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

  // Bandă accent sus
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 6, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 6, pageWidth, 1.5, 'F');

  let cursorY = 15;

  // Antet: Firmă (stânga)
  const logoOffsetX = drawCompanyLogo(doc, company.logoDataUrl, PAGE_MARGIN, cursorY, 18);
  const companyTextX = PAGE_MARGIN + logoOffsetX;

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(company.name || 'DevizRapid', companyTextX, cursorY + 4.5);

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  let companyMetaY = cursorY + 9.5;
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

  // Antet: Titlu ofertă și metadate (dreapta)
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(15);
  doc.setTextColor(29, 78, 216);
  doc.text('OFERTĂ / DEVIZ', pageWidth - PAGE_MARGIN, cursorY + 4.5, {
    align: 'right',
  });

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Nr: ${quote.quoteNumber}`, pageWidth - PAGE_MARGIN, cursorY + 10, {
    align: 'right',
  });

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Data emiterii: ${summary.issuedDateFormatted}`,
    pageWidth - PAGE_MARGIN,
    cursorY + 14.5,
    { align: 'right' },
  );
  doc.text(
    `Valabilă până la: ${summary.validUntilFormatted} (${quote.validityDays} zile)`,
    pageWidth - PAGE_MARGIN,
    cursorY + 18.8,
    { align: 'right' },
  );

  cursorY = Math.max(companyMetaY, cursorY + 21) + 5;

  // Card Client
  const addressLines = quote.clientAddress
    ? doc.splitTextToSize(`Adresă lucrare: ${quote.clientAddress}`, contentWidth - 8)
    : [];
  const clientBoxHeight = 16 + addressLines.length * 4.2;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(PAGE_MARGIN, cursorY, contentWidth, clientBoxHeight, 2.5, 2.5, 'FD');

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('CLIENT', PAGE_MARGIN + 4, cursorY + 5);

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(quote.clientName, PAGE_MARGIN + 4, cursorY + 10);

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Telefon: ${quote.clientPhone}`, PAGE_MARGIN + 4, cursorY + 14.4);

  if (addressLines.length > 0) {
    doc.text(addressLines, PAGE_MARGIN + 4, cursorY + 18.6);
  }

  cursorY += clientBoxHeight + 7;

  const renderCategorySection = (
    title: string,
    subtotalLabel: string,
    rows: ClientSafePdfLine[],
    subtotalValue: number,
    headFill: [number, number, number],
  ) => {
    if (rows.length === 0) return;

    if (cursorY > pageHeight - 45) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFont(FONT_FAMILY, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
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
        styles: {
          font: FONT_FAMILY,
          fontSize: 9,
          textColor: [30, 41, 59],
          cellPadding: 2.8,
          lineColor: [226, 232, 240],
          lineWidth: 0.2,
        },
        headStyles: {
          font: FONT_FAMILY,
          fontStyle: 'bold',
          fillColor: headFill,
          textColor: [255, 255, 255],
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
            data.cell.styles.fillColor = [241, 245, 249];
            data.cell.styles.textColor = [15, 23, 42];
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
        styles: {
          font: FONT_FAMILY,
          fontSize: 8.8,
          textColor: [30, 41, 59],
          cellPadding: 2.6,
          lineColor: [226, 232, 240],
          lineWidth: 0.2,
        },
        headStyles: {
          font: FONT_FAMILY,
          fontStyle: 'bold',
          fillColor: headFill,
          textColor: [255, 255, 255],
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
            data.cell.styles.fillColor = [241, 245, 249];
            data.cell.styles.textColor = [15, 23, 42];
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
    [29, 78, 216],
  );

  renderCategorySection(
    '2. Manoperă',
    'Subtotal Manoperă',
    summary.labor,
    summary.totals.laborSubtotal,
    [180, 83, 9],
  );

  // Bloc Totaluri
  const totalsBlockHeight = summary.totals.isVatPayer ? 42 : 28;
  if (cursorY + totalsBlockHeight > pageHeight - 25) {
    doc.addPage();
    cursorY = 18;
  }

  const boxWidth = 86;
  const boxX = pageWidth - PAGE_MARGIN - boxWidth;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(boxX, cursorY, boxWidth, totalsBlockHeight - 11, 2, 2, 'FD');

  let rowY = cursorY + 6;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  doc.text('Total Materiale:', boxX + 4, rowY);
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(formatCurrency(summary.totals.materialsSubtotal), boxX + boxWidth - 4, rowY, {
    align: 'right',
  });
  rowY += 6;

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Total Manoperă:', boxX + 4, rowY);
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(formatCurrency(summary.totals.laborSubtotal), boxX + boxWidth - 4, rowY, {
    align: 'right',
  });

  if (summary.totals.isVatPayer) {
    rowY += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(boxX + 4, rowY - 3.5, boxX + boxWidth - 4, rowY - 3.5);

    doc.setFont(FONT_FAMILY, 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('Subtotal fără TVA:', boxX + 4, rowY);
    doc.setFont(FONT_FAMILY, 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrency(summary.totals.subtotal), boxX + boxWidth - 4, rowY, {
      align: 'right',
    });

    rowY += 6;
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`TVA (${summary.totals.vatRate}%):`, boxX + 4, rowY);
    doc.setFont(FONT_FAMILY, 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrency(summary.totals.vatAmount), boxX + boxWidth - 4, rowY, {
      align: 'right',
    });
  }

  const grandTotalY = cursorY + totalsBlockHeight - 9.5;
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(boxX, grandTotalY, boxWidth, 12, 2, 2, 'F');

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(
    summary.totals.isVatPayer ? 'TOTAL (TVA inclus)' : 'TOTAL DE PLATĂ',
    boxX + 4,
    grandTotalY + 7.5,
  );
  doc.setFontSize(11);
  doc.setTextColor(251, 191, 36);
  doc.text(formatCurrency(summary.totals.total), boxX + boxWidth - 4, grandTotalY + 7.5, {
    align: 'right',
  });

  if (!summary.totals.isVatPayer) {
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Emitent neplătitor de TVA.',
      boxX + boxWidth,
      grandTotalY + 16,
      { align: 'right' },
    );
  }

  cursorY = grandTotalY + (summary.totals.isVatPayer ? 18 : 22);

  // Condiții de plată și observații
  const termsText = quote.terms.trim() || company.defaultTerms.trim();
  const notesText = quote.notes.trim();

  if (termsText || notesText) {
    const termsLines = termsText
      ? doc.splitTextToSize(termsText, contentWidth - 4)
      : [];
    const notesLines = notesText
      ? doc.splitTextToSize(notesText, contentWidth - 4)
      : [];
    const extraHeight =
      (termsLines.length ? 8 + termsLines.length * 4.5 : 0) +
      (notesLines.length ? 8 + notesLines.length * 4.5 : 0);

    if (cursorY + extraHeight > pageHeight - 18) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(PAGE_MARGIN, cursorY, pageWidth - PAGE_MARGIN, cursorY);
    cursorY += 5.5;

    if (termsLines.length > 0) {
      doc.setFont(FONT_FAMILY, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('Condiții de plată și valabilitate:', PAGE_MARGIN, cursorY);
      cursorY += 4.5;

      doc.setFont(FONT_FAMILY, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(71, 85, 105);
      doc.text(termsLines, PAGE_MARGIN, cursorY);
      cursorY += termsLines.length * 4.5 + 3.5;
    }

    if (notesLines.length > 0) {
      doc.setFont(FONT_FAMILY, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('Observații:', PAGE_MARGIN, cursorY);
      cursorY += 4.5;

      doc.setFont(FONT_FAMILY, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(71, 85, 105);
      doc.text(notesLines, PAGE_MARGIN, cursorY);
    }
  }

  // Subsol pe fiecare pagină
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(148, 163, 184);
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
