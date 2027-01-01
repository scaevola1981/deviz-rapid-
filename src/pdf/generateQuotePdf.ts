import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CompanyProfile, Quote } from '../types';
import { formatCurrency } from '../utils/calculations';
import {
  buildQuotePdfDataSummary,
  buildQuotePdfFilename,
  formatQuantity,
  type ClientSafePdfLine,
} from '../utils/pdfSummary';
import { ROBOTO_BOLD_BASE64, ROBOTO_REGULAR_BASE64 } from './robotoFonts';

export {
  buildQuotePdfDataSummary,
  buildQuotePdfFilename,
  type ClientSafePdfLine,
  type ClientSafePdfTotals,
  type QuotePdfDataSummary,
} from '../utils/pdfSummary';

const FONT_FAMILY = 'Roboto';
const PAGE_MARGIN = 15;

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

/**
 * Generează PDF în estetică minimalistă „Hârtie și Pix”:
 * fundal alb pur, linii fine #E2E8F0, accent discret #2563EB.
 */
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

  // Linie fină de accent #2563EB sus (estetică Hârtie și Pix)
  doc.setFillColor(37, 99, 235);
  doc.rect(PAGE_MARGIN, 12, contentWidth, 0.9, 'F');

  let cursorY = 18;

  // Antet: Firmă (stânga)
  const logoOffsetX = drawCompanyLogo(doc, company.logoDataUrl, PAGE_MARGIN, cursorY, 16);
  const companyTextX = PAGE_MARGIN + logoOffsetX;

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(company.name || 'DevizRapid', companyTextX, cursorY + 4.5);

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(100, 116, 139);

  let companyMetaY = cursorY + 9.2;
  if (company.cui) {
    doc.text(`CUI / CIF: ${company.cui}`, companyTextX, companyMetaY);
    companyMetaY += 4.2;
  }
  doc.text(`Telefon: ${company.phone}`, companyTextX, companyMetaY);
  companyMetaY += 4.2;
  if (company.email) {
    doc.text(`Email: ${company.email}`, companyTextX, companyMetaY);
    companyMetaY += 4.2;
  }

  // Antet: Titlu ofertă și metadate (dreapta)
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(37, 99, 235);
  doc.text('OFERTĂ DE PREȚ', pageWidth - PAGE_MARGIN, cursorY + 4, {
    align: 'right',
  });

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`#${quote.quoteNumber}`, pageWidth - PAGE_MARGIN, cursorY + 9.2, {
    align: 'right',
  });

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Data emiterii: ${summary.issuedDateFormatted}`,
    pageWidth - PAGE_MARGIN,
    cursorY + 13.8,
    { align: 'right' },
  );
  doc.text(
    `Valabilă până la: ${summary.validUntilFormatted} (${quote.validityDays} zile)`,
    pageWidth - PAGE_MARGIN,
    cursorY + 18,
    { align: 'right' },
  );

  cursorY = Math.max(companyMetaY, cursorY + 20) + 4;

  // Separator fin
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(PAGE_MARGIN, cursorY, pageWidth - PAGE_MARGIN, cursorY);
  cursorY += 5;

  // Card Client minimalist (#F8FAFC, bordură #E2E8F0)
  const addressLines = quote.clientAddress
    ? doc.splitTextToSize(`Adresă lucrare: ${quote.clientAddress}`, contentWidth - 8)
    : [];
  const clientBoxHeight = 15.5 + addressLines.length * 4.2;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(PAGE_MARGIN, cursorY, contentWidth, clientBoxHeight, 1.8, 1.8, 'FD');

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('CLIENT', PAGE_MARGIN + 4, cursorY + 4.8);

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(quote.clientName, PAGE_MARGIN + 4, cursorY + 9.6);

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Telefon: ${quote.clientPhone}`, PAGE_MARGIN + 4, cursorY + 13.8);

  if (addressLines.length > 0) {
    doc.text(addressLines, PAGE_MARGIN + 4, cursorY + 18);
  }

  cursorY += clientBoxHeight + 8;

  const renderCategorySection = (
    title: string,
    descriptionHeader: string,
    priceHeader: string,
    subtotalLabel: string,
    rows: ClientSafePdfLine[],
    subtotalValue: number,
  ) => {
    if (rows.length === 0) return;

    if (cursorY > pageHeight - 45) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFont(FONT_FAMILY, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), PAGE_MARGIN, cursorY);
    cursorY += 2.2;

    if (quote.hideUnitPrices) {
      const body = rows.map((row) => [
        String(row.index),
        row.name,
        row.unitLabel,
        formatQuantity(row.quantity),
      ]);

      body.push(['', subtotalLabel, '', formatCurrency(subtotalValue)]);

      autoTable(doc, {
        startY: cursorY,
        margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
        head: [['Nr.', descriptionHeader, 'U.M.', 'Cant. / Total']],
        body,
        theme: 'plain',
        styles: {
          font: FONT_FAMILY,
          fontSize: 8.8,
          textColor: [15, 23, 42],
          cellPadding: { top: 2.6, right: 2.5, bottom: 2.6, left: 2.5 },
          lineColor: [226, 232, 240],
          lineWidth: { bottom: 0.25 },
        },
        headStyles: {
          font: FONT_FAMILY,
          fontStyle: 'bold',
          fillColor: [248, 250, 252],
          textColor: [100, 116, 139],
          fontSize: 8.3,
          lineColor: [226, 232, 240],
          lineWidth: { top: 0.3, bottom: 0.35 },
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 11, textColor: [100, 116, 139] },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 18, textColor: [100, 116, 139] },
          3: { halign: 'right', cellWidth: 38 },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.row.index === body.length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [248, 250, 252];
            data.cell.styles.textColor = [15, 23, 42];
            data.cell.styles.lineWidth = { top: 0.35, bottom: 0.35 };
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

      body.push(['', subtotalLabel, '', '', '', formatCurrency(subtotalValue)]);

      autoTable(doc, {
        startY: cursorY,
        margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
        head: [['Nr.', descriptionHeader, 'U.M.', 'Cant.', priceHeader, 'Total']],
        body,
        theme: 'plain',
        styles: {
          font: FONT_FAMILY,
          fontSize: 8.8,
          textColor: [15, 23, 42],
          cellPadding: { top: 2.6, right: 2.3, bottom: 2.6, left: 2.3 },
          lineColor: [226, 232, 240],
          lineWidth: { bottom: 0.25 },
        },
        headStyles: {
          font: FONT_FAMILY,
          fontStyle: 'bold',
          fillColor: [248, 250, 252],
          textColor: [100, 116, 139],
          fontSize: 8.2,
          lineColor: [226, 232, 240],
          lineWidth: { top: 0.3, bottom: 0.35 },
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 10, textColor: [100, 116, 139] },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 16, textColor: [100, 116, 139] },
          3: { halign: 'right', cellWidth: 15 },
          4: { halign: 'right', cellWidth: 29, textColor: [100, 116, 139] },
          5: { halign: 'right', cellWidth: 32 },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.row.index === body.length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [248, 250, 252];
            data.cell.styles.textColor = [15, 23, 42];
            data.cell.styles.lineWidth = { top: 0.35, bottom: 0.35 };
          }
        },
      });
    }

    cursorY = getLastTableFinalY(doc, cursorY + 20) + 8;
  };

  renderCategorySection(
    'Materiale',
    'Denumire',
    'Preț unitar',
    'Subtotal Materiale',
    summary.materials,
    summary.totals.materialsSubtotal,
  );

  renderCategorySection(
    'Manoperă',
    'Descriere lucrare',
    'Tarif',
    'Subtotal Manoperă',
    summary.labor,
    summary.totals.laborSubtotal,
  );

  // Bloc Totaluri minimalist aliniat dreapta
  const totalsBlockHeight = summary.totals.isVatPayer ? 42 : 29;
  if (cursorY + totalsBlockHeight > pageHeight - 25) {
    doc.addPage();
    cursorY = 18;
  }

  const boxWidth = 86;
  const boxX = pageWidth - PAGE_MARGIN - boxWidth;
  let rowY = cursorY + 4;

  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(100, 116, 139);
  doc.text('Subtotal Materiale:', boxX, rowY);
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(formatCurrency(summary.totals.materialsSubtotal), boxX + boxWidth, rowY, {
    align: 'right',
  });
  rowY += 5.8;

  doc.setTextColor(100, 116, 139);
  doc.text('Subtotal Manoperă:', boxX, rowY);
  doc.setTextColor(15, 23, 42);
  doc.text(formatCurrency(summary.totals.laborSubtotal), boxX + boxWidth, rowY, {
    align: 'right',
  });

  if (summary.totals.isVatPayer) {
    rowY += 5.8;
    doc.setDrawColor(226, 232, 240);
    doc.line(boxX, rowY - 3.6, boxX + boxWidth, rowY - 3.6);

    doc.setTextColor(100, 116, 139);
    doc.text('Subtotal fără TVA:', boxX, rowY);
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrency(summary.totals.subtotal), boxX + boxWidth, rowY, {
      align: 'right',
    });

    rowY += 5.8;
    doc.setTextColor(100, 116, 139);
    doc.text(`TVA (${summary.totals.vatRate}%):`, boxX, rowY);
    doc.setTextColor(15, 23, 42);
    doc.text(formatCurrency(summary.totals.vatAmount), boxX + boxWidth, rowY, {
      align: 'right',
    });
  }

  const grandTotalY = rowY + 4;
  doc.setFillColor(239, 246, 255);
  doc.rect(boxX - 2, grandTotalY, boxWidth + 4, 11.5, 'F');
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.7);
  doc.line(boxX - 2, grandTotalY, boxX + boxWidth + 2, grandTotalY);

  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    summary.totals.isVatPayer ? 'TOTAL (TVA inclus)' : 'TOTAL DE PLATĂ',
    boxX + 1,
    grandTotalY + 7.2,
  );
  doc.setFontSize(11.5);
  doc.setTextColor(37, 99, 235);
  doc.text(formatCurrency(summary.totals.total), boxX + boxWidth - 1, grandTotalY + 7.4, {
    align: 'right',
  });

  if (!summary.totals.isVatPayer) {
    doc.setFont(FONT_FAMILY, 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(100, 116, 139);
    doc.text('Emitent neplătitor de TVA.', boxX + boxWidth, grandTotalY + 15.5, {
      align: 'right',
    });
  }

  cursorY = grandTotalY + (summary.totals.isVatPayer ? 18 : 22);

  // Condiții de plată și observații
  const termsText = quote.terms.trim() || company.defaultTerms.trim();
  const notesText = quote.notes.trim();

  if (termsText || notesText) {
    const termsLines = termsText
      ? doc.splitTextToSize(termsText, contentWidth)
      : [];
    const notesLines = notesText
      ? doc.splitTextToSize(notesText, contentWidth)
      : [];
    const extraHeight =
      (termsLines.length ? 8 + termsLines.length * 4.4 : 0) +
      (notesLines.length ? 8 + notesLines.length * 4.4 : 0);

    if (cursorY + extraHeight > pageHeight - 20) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(PAGE_MARGIN, cursorY, pageWidth - PAGE_MARGIN, cursorY);
    cursorY += 5.5;

    if (termsLines.length > 0) {
      doc.setFont(FONT_FAMILY, 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(15, 23, 42);
      doc.text('Condiții de plată:', PAGE_MARGIN, cursorY);
      cursorY += 4.3;

      doc.setFont(FONT_FAMILY, 'normal');
      doc.setFontSize(8.6);
      doc.setTextColor(100, 116, 139);
      doc.text(termsLines, PAGE_MARGIN, cursorY);
      cursorY += termsLines.length * 4.4 + 3.5;
    }

    if (notesLines.length > 0) {
      doc.setFont(FONT_FAMILY, 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(15, 23, 42);
      doc.text('Observații:', PAGE_MARGIN, cursorY);
      cursorY += 4.3;

      doc.setFont(FONT_FAMILY, 'normal');
      doc.setFontSize(8.6);
      doc.setTextColor(100, 116, 139);
      doc.text(notesLines, PAGE_MARGIN, cursorY);
    }
  }

  // Subsol curat pe fiecare pagină cu mențiunea automată de valabilitate
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(PAGE_MARGIN, pageHeight - 13, pageWidth - PAGE_MARGIN, pageHeight - 13);

    doc.setFont(FONT_FAMILY, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Ofertă valabilă până la data de ${summary.validUntilFormatted}`,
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
