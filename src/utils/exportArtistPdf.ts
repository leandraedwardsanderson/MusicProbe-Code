import { jsPDF } from 'jspdf';
import type { ArtistPageData, NewsStory, ThemeMode } from '../types';

type RgbTuple = [number, number, number];

interface PdfThemePalette {
  bgHex: string;
  bg: RgbTuple;
  inkCharcoal: RgbTuple;
  inkBody: RgbTuple;
  inkTaupe: RgbTuple;
  accentMauve: RgbTuple;
  borderRose: RgbTuple;
  underlineRose: RgbTuple;
}

const PDF_PALETTES: Record<ThemeMode, PdfThemePalette> = {
  light: {
    bgHex: '#fdfbfa',
    bg: [253, 251, 250],
    inkCharcoal: [31, 26, 28],
    inkBody: [48, 43, 45],
    inkTaupe: [110, 98, 102],
    accentMauve: [169, 128, 136],
    borderRose: [234, 216, 215],
    underlineRose: [217, 184, 176],
  },
  orange: {
    bgHex: '#fff6ef',
    bg: [255, 246, 239],
    inkCharcoal: [79, 0, 11],
    inkBody: [92, 18, 28],
    inkTaupe: [114, 0, 38],
    accentMauve: [206, 66, 87],
    borderRose: [255, 195, 165],
    underlineRose: [255, 127, 81],
  },
  blue: {
    bgHex: '#edf2fb',
    bg: [237, 242, 251],
    inkCharcoal: [19, 35, 71],
    inkBody: [36, 54, 92],
    inkTaupe: [59, 82, 128],
    accentMauve: [44, 74, 135],
    borderRose: [204, 219, 253],
    underlineRose: [171, 196, 255],
  },
  dark: {
    bgHex: '#3A0519',
    bg: [58, 5, 25],
    inkCharcoal: [253, 242, 246],
    inkBody: [246, 224, 233],
    inkTaupe: [239, 136, 173],
    accentMauve: [239, 136, 173],
    borderRose: [103, 13, 47],
    underlineRose: [165, 56, 96],
  },
  simple: {
    bgHex: '#ffffff',
    bg: [255, 255, 255],
    inkCharcoal: [0, 0, 0],
    inkBody: [20, 20, 20],
    inkTaupe: [82, 82, 82],
    accentMauve: [0, 0, 0],
    borderRose: [212, 212, 212],
    underlineRose: [0, 0, 0],
  },
};

interface LoadedPdfImage {
  dataUrl: string;
  width: number;
  height: number;
}

interface FontAssets {
  newsreaderSemiBold: string;
  newsreaderItalic: string;
  ralewayRegular: string;
  ralewayMedium: string;
  ralewaySemiBold: string;
}

interface PdfLayoutScale {
  marginX: number;
  marginTop: number;
  marginBottom: number;
  maxImgW: number;
  maxImgH: number;
  titleSize: number;
  titleLineH: number;
  summarySize: number;
  summaryLineH: number;
  bioHeadingSize: number;
  bioSize: number;
  bioLineH: number;
  bioParaGap: number;
  newsHeadingSize: number;
  newsSize: number;
  newsLineH: number;
  newsParaGap: number;
  newsStoryGap: number;
  dropCapSize: number;
}

interface LayoutMeasurement {
  fitsOnOnePage: boolean;
  bioOverflow: boolean;
  newsOverflow: boolean;
  newsAvailableColHeight: number;
}

const STANDARD_SCALE: PdfLayoutScale = {
  marginX: 15,
  marginTop: 14,
  marginBottom: 13,
  maxImgW: 62,
  maxImgH: 74,
  titleSize: 22,
  titleLineH: 7.8,
  summarySize: 9.8,
  summaryLineH: 4.5,
  bioHeadingSize: 14,
  bioSize: 9.2,
  bioLineH: 4.3,
  bioParaGap: 2.2,
  newsHeadingSize: 16,
  newsSize: 9.0,
  newsLineH: 4.2,
  newsParaGap: 2.0,
  newsStoryGap: 4.8,
  dropCapSize: 24,
};

const COMPACT_SCALE: PdfLayoutScale = {
  marginX: 14,
  marginTop: 12,
  marginBottom: 11,
  maxImgW: 54,
  maxImgH: 64,
  titleSize: 20,
  titleLineH: 7.0,
  summarySize: 9.2,
  summaryLineH: 4.1,
  bioHeadingSize: 13,
  bioSize: 8.5,
  bioLineH: 3.85,
  bioParaGap: 1.6,
  newsHeadingSize: 14.5,
  newsSize: 8.3,
  newsLineH: 3.75,
  newsParaGap: 1.4,
  newsStoryGap: 3.4,
  dropCapSize: 21,
};

let cachedFontsPromise: Promise<FontAssets | null> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function fetchFontBase64(path: string): Promise<string> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to fetch font: ${path}`);
  const buf = await res.arrayBuffer();
  return arrayBufferToBase64(buf);
}

async function getFontAssets(): Promise<FontAssets | null> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchFontBase64('/fonts/Newsreader-SemiBold.ttf'),
      fetchFontBase64('/fonts/Newsreader-Italic.ttf'),
      fetchFontBase64('/fonts/Raleway-Regular.ttf'),
      fetchFontBase64('/fonts/Raleway-Medium.ttf'),
      fetchFontBase64('/fonts/Raleway-SemiBold.ttf'),
    ])
      .then(
        ([
          newsreaderSemiBold,
          newsreaderItalic,
          ralewayRegular,
          ralewayMedium,
          ralewaySemiBold,
        ]) => ({
          newsreaderSemiBold,
          newsreaderItalic,
          ralewayRegular,
          ralewayMedium,
          ralewaySemiBold,
        })
      )
      .catch(() => null);
  }
  return cachedFontsPromise;
}

function registerEditorialFonts(doc: jsPDF, fonts: FontAssets | null): boolean {
  if (!fonts) return false;
  try {
    doc.addFileToVFS('Newsreader-SemiBold.ttf', fonts.newsreaderSemiBold);
    doc.addFont('Newsreader-SemiBold.ttf', 'Newsreader', 'normal');

    doc.addFileToVFS('Newsreader-Italic.ttf', fonts.newsreaderItalic);
    doc.addFont('Newsreader-Italic.ttf', 'Newsreader', 'italic');

    doc.addFileToVFS('Raleway-Regular.ttf', fonts.ralewayRegular);
    doc.addFont('Raleway-Regular.ttf', 'Raleway', 'normal');

    doc.addFileToVFS('Raleway-Medium.ttf', fonts.ralewayMedium);
    doc.addFont('Raleway-Medium.ttf', 'RalewayMedium', 'normal');

    doc.addFileToVFS('Raleway-SemiBold.ttf', fonts.ralewaySemiBold);
    doc.addFont('Raleway-SemiBold.ttf', 'Raleway', 'bold');
    return true;
  } catch {
    return false;
  }
}

async function loadImageForPdf(
  imageUrl: string,
  bgHex: string
): Promise<LoadedPdfImage | null> {
  try {
    const proxyUrl = `/api/artists/image-proxy?url=${encodeURIComponent(imageUrl)}`;
    const response = await fetch(proxyUrl);
    if (!response.ok) return null;

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });

      const maxPx = 900;
      const scale = Math.min(
        1,
        maxPx / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const targetW = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
      const targetH = Math.max(1, Math.round((img.naturalHeight || 400) * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // Paint active theme page background in corners and clip to rounded rectangle
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, targetW, targetH);

      const radius = Math.round(Math.min(targetW, targetH) * 0.055);
      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.lineTo(targetW - radius, 0);
      ctx.quadraticCurveTo(targetW, 0, targetW, radius);
      ctx.lineTo(targetW, targetH - radius);
      ctx.quadraticCurveTo(targetW, targetH, targetW - radius, targetH);
      ctx.lineTo(radius, targetH);
      ctx.quadraticCurveTo(0, targetH, 0, targetH - radius);
      ctx.lineTo(0, radius);
      ctx.quadraticCurveTo(0, 0, radius, 0);
      ctx.closePath();
      ctx.clip();

      ctx.drawImage(img, 0, 0, targetW, targetH);

      return {
        dataUrl: canvas.toDataURL('image/jpeg', 0.92),
        width: targetW,
        height: targetH,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+(?:[.!?]+["'”’)]*|$)/g);
  return parts ? parts.map((s) => s.trim()).filter(Boolean) : [cleaned];
}

function trimLastSentenceOrClause(text: string): string {
  const sentences = splitSentences(text);
  if (sentences.length > 1) {
    return sentences.slice(0, -1).join(' ');
  }
  // Single sentence: trim cleanly by words with ellipsis
  const words = text.trim().split(/\s+/);
  if (words.length <= 12) return text.trim();
  const targetLen = Math.max(10, Math.floor(words.length * 0.78));
  return `${words.slice(0, targetLen).join(' ').replace(/[,;:\-]+$/, '')}...`;
}

async function requestServerNewsSummary(
  artistName: string,
  stories: NewsStory[],
  maxWordsPerStory: number
): Promise<NewsStory[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const resp = await fetch('/api/artists/summarize-news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          artistName,
          stories,
          maxWordsPerStory,
        }),
      });
      if (!resp.ok) return null;
      const json = (await resp.json()) as { stories?: NewsStory[] };
      if (Array.isArray(json.stories) && json.stories.length > 0) {
        return json.stories;
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

function renderSinglePageDocument(options: {
  doc: jsPDF;
  hasCustomFonts: boolean;
  data: ArtistPageData;
  loadedImage: LoadedPdfImage | null;
  bioParagraphs: string[];
  newsStories: NewsStory[];
  scale: PdfLayoutScale;
  palette: PdfThemePalette;
  draw: boolean;
}): LayoutMeasurement {
  const {
    doc,
    hasCustomFonts,
    data,
    loadedImage,
    bioParagraphs,
    newsStories,
    scale,
    palette,
    draw,
  } = options;

  const headingFont = hasCustomFonts ? 'Newsreader' : 'times';
  const bodyFont = hasCustomFonts ? 'Raleway' : 'helvetica';
  const mediumFont = hasCustomFonts ? 'RalewayMedium' : 'helvetica';

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const { marginX, marginTop, marginBottom } = scale;
  const contentWidth = pageWidth - marginX * 2;
  const maxY = pageHeight - marginBottom;

  // Active MusicProbe theme palette
  const BG_ALABASTER = palette.bg;
  const INK_CHARCOAL = palette.inkCharcoal;
  const INK_BODY = palette.inkBody;
  const INK_TAUPE = palette.inkTaupe;
  const ACCENT_MAUVE = palette.accentMauve;
  const BORDER_ROSE = palette.borderRose;
  const UNDERLINE_ROSE = palette.underlineRose;

  if (draw) {
    doc.setFillColor(...BG_ALABASTER);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  }

  let y = marginTop;

  const drawSingleColParagraph = (pOpts: {
    text: string;
    x: number;
    width: number;
    startY: number;
    fontSize: number;
    lineHeight: number;
    fontName: string;
    textColor: [number, number, number];
    dropCap?: boolean;
  }): { endY: number; overflowed: boolean } => {
    const trimmed = pOpts.text.trim();
    if (!trimmed) return { endY: pOpts.startY, overflowed: false };

    let curY = pOpts.startY;
    let overflowed = false;
    const firstChar = trimmed[0];
    const useDropCap =
      pOpts.dropCap && trimmed.length > 20 && /[A-Za-z0-9]/.test(firstChar);

    if (useDropCap) {
      doc.setFont(headingFont, 'normal');
      doc.setFontSize(scale.dropCapSize);
      const dropW = doc.getTextWidth(firstChar) + 2.0;

      const restText = trimmed.slice(1);
      doc.setFont(pOpts.fontName, 'normal');
      doc.setFontSize(pOpts.fontSize);

      const narrowWidth = Math.max(24, pOpts.width - dropW);
      const allNarrowLines = doc.splitTextToSize(restText, narrowWidth) as string[];
      const dropRowCount = 3;
      const topLines = allNarrowLines.slice(0, dropRowCount);
      const remainingText = allNarrowLines.slice(dropRowCount).join(' ').trim();
      const bottomLines = remainingText
        ? (doc.splitTextToSize(remainingText, pOpts.width) as string[])
        : [];

      if (curY + pOpts.lineHeight * 2 > maxY) {
        return { endY: curY, overflowed: true };
      }

      if (draw) {
        doc.setFont(headingFont, 'normal');
        doc.setFontSize(scale.dropCapSize);
        doc.setTextColor(...INK_CHARCOAL);
        doc.text(firstChar, pOpts.x, curY + 5.2);
      }

      const totalLines = topLines.length + bottomLines.length;
      for (let i = 0; i < totalLines; i++) {
        if (curY + pOpts.lineHeight > maxY) {
          overflowed = true;
          break;
        }
        const isTop = i < topLines.length;
        const line = isTop ? topLines[i] : bottomLines[i - topLines.length];
        const lineX = isTop ? pOpts.x + dropW : pOpts.x;

        if (draw) {
          doc.setFont(pOpts.fontName, 'normal');
          doc.setFontSize(pOpts.fontSize);
          doc.setTextColor(...pOpts.textColor);
          doc.text(line, lineX, curY);
        }
        curY += pOpts.lineHeight;
      }
      return { endY: curY, overflowed };
    }

    doc.setFont(pOpts.fontName, 'normal');
    doc.setFontSize(pOpts.fontSize);
    const lines = doc.splitTextToSize(trimmed, pOpts.width) as string[];

    for (const line of lines) {
      if (curY + pOpts.lineHeight > maxY) {
        overflowed = true;
        break;
      }
      if (draw) {
        doc.setFont(pOpts.fontName, 'normal');
        doc.setFontSize(pOpts.fontSize);
        doc.setTextColor(...pOpts.textColor);
        doc.text(line, pOpts.x, curY);
      }
      curY += pOpts.lineHeight;
    }

    return { endY: curY, overflowed };
  };

  // Header Masthead matching website Header.tsx
  if (draw) {
    doc.setFont(headingFont, 'normal');
    doc.setFontSize(15.5);
    doc.setTextColor(...INK_CHARCOAL);
    doc.text('MusicProbe', marginX, y);

    const dateLabel = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(data.generatedAt || Date.now()));
    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...INK_TAUPE);
    doc.text(dateLabel, pageWidth - marginX, y, { align: 'right' });
  }

  y += 3.2;
  if (draw) {
    doc.setDrawColor(...BORDER_ROSE);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
  }
  y += 7;

  // Lead Section: Picture left + Metadata, Artist Title, Summary right
  const summaryText = (data.summary || '').trim();
  const metaParts = [data.genre, data.origin, data.ageOrActiveYears].filter(Boolean);

  const leadStartY = y;
  let rightColX = marginX;
  let rightColW = contentWidth;
  let pictureBottomY = leadStartY;

  if (loadedImage) {
    const colGap = 7;
    const imgScale = Math.min(
      scale.maxImgW / loadedImage.width,
      scale.maxImgH / loadedImage.height
    );
    const drawW = loadedImage.width * imgScale;
    const drawH = loadedImage.height * imgScale;

    if (draw) {
      doc.addImage(loadedImage.dataUrl, 'JPEG', marginX, leadStartY, drawW, drawH);
      doc.setDrawColor(...BORDER_ROSE);
      doc.setLineWidth(0.35);
      doc.roundedRect(marginX, leadStartY, drawW, drawH, 3.2, 3.2, 'S');

      doc.setFont(headingFont, 'italic');
      doc.setFontSize(7.8);
      doc.setTextColor(...INK_TAUPE);
      doc.text(`Archive portrait — ${data.artistName}`, marginX, leadStartY + drawH + 4.2);
    }

    pictureBottomY = leadStartY + drawH + 6.5;
    rightColX = marginX + drawW + colGap;
    rightColW = contentWidth - drawW - colGap;
  }

  let rightY = leadStartY + 1.8;

  if (metaParts.length > 0) {
    doc.setFont(bodyFont, 'bold');
    doc.setFontSize(7.8);
    const metaLines = doc.splitTextToSize(
      metaParts.join('  ·  ').toUpperCase(),
      rightColW
    ) as string[];
    for (const line of metaLines) {
      if (draw) {
        doc.setTextColor(...ACCENT_MAUVE);
        doc.text(line, rightColX, rightY);
      }
      rightY += 3.8;
    }
    rightY += 2.0;
  }

  doc.setFont(headingFont, 'normal');
  doc.setFontSize(scale.titleSize);
  const titleLines = doc.splitTextToSize(data.artistName, rightColW) as string[];
  for (const line of titleLines) {
    if (draw) {
      doc.setTextColor(...INK_CHARCOAL);
      doc.text(line, rightColX, rightY);
    }
    rightY += scale.titleLineH;
  }

  rightY += 0.8;
  if (draw) {
    doc.setDrawColor(...BORDER_ROSE);
    doc.setLineWidth(0.3);
    doc.line(rightColX, rightY, rightColX + rightColW, rightY);
  }
  rightY += 4.8;

  if (summaryText) {
    const summaryRes = drawSingleColParagraph({
      text: summaryText,
      x: rightColX,
      width: rightColW,
      startY: rightY,
      fontSize: scale.summarySize,
      lineHeight: scale.summaryLineH,
      fontName: mediumFont,
      textColor: INK_CHARCOAL,
    });
    rightY = summaryRes.endY + 2;
  }

  // Artist Biography across full editorial measure below lead row
  y = Math.max(pictureBottomY, rightY) + 2.5;

  let bioOverflow = false;
  if (bioParagraphs.length > 0) {
    if (y + 14 > maxY) {
      bioOverflow = true;
    } else {
      if (draw) {
        doc.setFont(headingFont, 'normal');
        doc.setFontSize(scale.bioHeadingSize);
        doc.setTextColor(...INK_CHARCOAL);
        doc.text('Artist Biography', marginX, y);
      }
      y += 5.5;

      for (let i = 0; i < bioParagraphs.length; i++) {
        const res = drawSingleColParagraph({
          text: bioParagraphs[i],
          x: marginX,
          width: contentWidth,
          startY: y,
          fontSize: scale.bioSize,
          lineHeight: scale.bioLineH,
          fontName: bodyFont,
          textColor: INK_BODY,
          dropCap: i === 0,
        });
        y = res.endY + scale.bioParaGap;
        if (res.overflowed) {
          bioOverflow = true;
          break;
        }
      }
    }
  }

  // Latest News section in 2-column newspaper layout on the SAME page
  let newsOverflow = false;
  let newsAvailableColHeight = 0;

  if (newsStories.length > 0) {
    const minNewsStartSpace = 18;
    if (y + minNewsStartSpace > maxY) {
      newsOverflow = true;
      newsAvailableColHeight = 0;
    } else {
      y += 1.5;
      if (draw) {
        doc.setDrawColor(...BORDER_ROSE);
        doc.setLineWidth(0.35);
        doc.line(marginX, y, pageWidth - marginX, y);
      }
      y += 6.5;

      if (draw) {
        doc.setFont(headingFont, 'normal');
        doc.setFontSize(scale.newsHeadingSize);
        doc.setTextColor(...INK_CHARCOAL);
        doc.text('Latest News', marginX, y);
      }
      y += 2.2;

      if (draw) {
        doc.setDrawColor(...BORDER_ROSE);
        doc.setLineWidth(0.3);
        doc.line(marginX, y, pageWidth - marginX, y);
      }
      y += 5.8;

      const colGap = 8.5;
      const colWidth = (contentWidth - colGap) / 2;
      const sectionStartY = y;
      newsAvailableColHeight = Math.max(0, maxY - sectionStartY);

      let colIndex = 0;
      let colY = sectionStartY;

      const getColX = (idx: number) => marginX + idx * (colWidth + colGap);

      const moveToNextColumn = (): boolean => {
        if (colIndex === 0) {
          colIndex = 1;
          colY = sectionStartY;
          return true;
        }
        newsOverflow = true;
        return false;
      };

      for (let sIdx = 0; sIdx < newsStories.length && !newsOverflow; sIdx++) {
        const story = newsStories[sIdx];
        const storyParas = story.paragraphs.slice(0, 2).map((p) => p.trim()).filter(Boolean);
        if (storyParas.length === 0) continue;

        const sourceLabel = `${story.sourceName}${
          story.publishedDate ? ` (${story.publishedDate})` : ''
        }`;

        for (let pIdx = 0; pIdx < storyParas.length && !newsOverflow; pIdx++) {
          const isFirstStoryFirstPara = sIdx === 0 && pIdx === 0;
          const isLastPara = pIdx === storyParas.length - 1;
          const paraText = storyParas[pIdx];

          // Break paragraph into column lines (supporting drop cap on first story's first paragraph)
          type RenderedLine = {
            text: string;
            xOffset: number;
            availW: number;
          };
          const renderedLines: RenderedLine[] = [];
          let dropCapChar: string | null = null;

          if (
            isFirstStoryFirstPara &&
            paraText.length > 20 &&
            /[A-Za-z0-9]/.test(paraText[0])
          ) {
            dropCapChar = paraText[0];
            doc.setFont(headingFont, 'normal');
            doc.setFontSize(scale.dropCapSize);
            const dropW = doc.getTextWidth(dropCapChar) + 2.0;

            doc.setFont(bodyFont, 'normal');
            doc.setFontSize(scale.newsSize);
            const narrowW = Math.max(20, colWidth - dropW);
            const allNarrowLines = doc.splitTextToSize(paraText.slice(1), narrowW) as string[];
            const dropRowCount = 3;
            const topLines = allNarrowLines.slice(0, dropRowCount);
            const restText = allNarrowLines.slice(dropRowCount).join(' ').trim();
            const bottomLines = restText
              ? (doc.splitTextToSize(restText, colWidth) as string[])
              : [];

            for (const tl of topLines) {
              renderedLines.push({ text: tl, xOffset: dropW, availW: narrowW });
            }
            for (const bl of bottomLines) {
              renderedLines.push({ text: bl, xOffset: 0, availW: colWidth });
            }
          } else {
            doc.setFont(bodyFont, 'normal');
            doc.setFontSize(scale.newsSize);
            const lines = doc.splitTextToSize(paraText, colWidth) as string[];
            for (const l of lines) {
              renderedLines.push({ text: l, xOffset: 0, availW: colWidth });
            }
          }

          if (dropCapChar) {
            if (colY + scale.newsLineH * 3 > maxY && !moveToNextColumn()) {
              break;
            }
            if (draw) {
              doc.setFont(headingFont, 'normal');
              doc.setFontSize(scale.dropCapSize);
              doc.setTextColor(...INK_CHARCOAL);
              doc.text(dropCapChar, getColX(colIndex), colY + 5.0);
            }
          }

          for (let lIdx = 0; lIdx < renderedLines.length; lIdx++) {
            const rl = renderedLines[lIdx];
            const isLastLine = isLastPara && lIdx === renderedLines.length - 1;

            if (colY + scale.newsLineH > maxY) {
              if (!moveToNextColumn()) break;
            }

            const drawX = getColX(colIndex) + rl.xOffset;
            if (draw) {
              doc.setFont(bodyFont, 'normal');
              doc.setFontSize(scale.newsSize);
              doc.setTextColor(...INK_BODY);
              doc.text(rl.text, drawX, colY);
            }

            if (isLastLine) {
              doc.setFont(bodyFont, 'normal');
              doc.setFontSize(scale.newsSize);
              const lineW = doc.getTextWidth(rl.text);
              const gapW = doc.getTextWidth('  ');
              doc.setFont(bodyFont, 'bold');
              doc.setFontSize(scale.newsSize - 0.5);
              const linkW = doc.getTextWidth(sourceLabel);

              if (lineW + gapW + linkW <= rl.availW) {
                if (draw) {
                  const lx = drawX + lineW + gapW;
                  doc.setTextColor(...ACCENT_MAUVE);
                  doc.textWithLink(sourceLabel, lx, colY, { url: story.sourceUrl });
                  doc.setDrawColor(...UNDERLINE_ROSE);
                  doc.setLineWidth(0.25);
                  doc.line(lx, colY + 0.85, lx + linkW, colY + 0.85);
                }
              } else {
                colY += scale.newsLineH;
                if (colY + scale.newsLineH > maxY) {
                  if (!moveToNextColumn()) break;
                }
                if (draw) {
                  const lx = getColX(colIndex);
                  doc.setTextColor(...ACCENT_MAUVE);
                  doc.textWithLink(sourceLabel, lx, colY, { url: story.sourceUrl });
                  doc.setDrawColor(...UNDERLINE_ROSE);
                  doc.setLineWidth(0.25);
                  doc.line(lx, colY + 0.85, lx + linkW, colY + 0.85);
                }
              }
            }

            colY += scale.newsLineH;
          }

          if (!isLastPara && !newsOverflow) {
            colY += scale.newsParaGap;
          }
        }

        if (!newsOverflow && sIdx < newsStories.length - 1) {
          colY += scale.newsStoryGap;
          if (colY + scale.newsLineH * 2 > maxY && colIndex === 0) {
            colIndex = 1;
            colY = sectionStartY;
          }
        }
      }
    }
  }

  return {
    fitsOnOnePage: !bioOverflow && !newsOverflow,
    bioOverflow,
    newsOverflow,
    newsAvailableColHeight,
  };
}

function condenseStoriesDeterministically(
  measureFn: (stories: NewsStory[]) => LayoutMeasurement,
  initialStories: NewsStory[]
): NewsStory[] {
  const working: NewsStory[] = initialStories.map((s) => ({
    ...s,
    paragraphs: [s.paragraphs.map((p) => p.trim()).filter(Boolean).join(' ')],
  }));

  for (let guard = 0; guard < 40; guard++) {
    const m = measureFn(working);
    if (m.fitsOnOnePage) return working;

    // Find the longest story with more than minimal text and shorten by one sentence/clause
    let longestIdx = -1;
    let longestLen = 0;
    for (let i = 0; i < working.length; i++) {
      const text = working[i].paragraphs[0] || '';
      if (text.length > longestLen && text.length > 60) {
        longestLen = text.length;
        longestIdx = i;
      }
    }

    if (longestIdx === -1) {
      // If all stories are already minimal and still don't fit, drop excess stories from the end
      if (working.length > 1) {
        working.pop();
        continue;
      }
      break;
    }

    const prevText = working[longestIdx].paragraphs[0];
    const nextText = trimLastSentenceOrClause(prevText);
    if (nextText === prevText) {
      if (working.length > 1) {
        working.pop();
        continue;
      }
      break;
    }
    working[longestIdx] = {
      ...working[longestIdx],
      paragraphs: [nextText],
    };
  }

  return working;
}

function condenseBiographyIfNeeded(
  measureFn: (bio: string[]) => LayoutMeasurement,
  initialBio: string[],
  hasNews: boolean
): string[] {
  const working = [...initialBio];
  for (let guard = 0; guard < 30; guard++) {
    const m = measureFn(working);
    const hasRoomForNews = !hasNews || m.newsAvailableColHeight >= 60;
    if (!m.bioOverflow && hasRoomForNews) return working;

    if (working.length === 0) break;
    const lastIdx = working.length - 1;
    const sentences = splitSentences(working[lastIdx]);
    if (sentences.length > 1) {
      working[lastIdx] = sentences.slice(0, -1).join(' ');
    } else if (working.length > 1) {
      working.pop();
    } else {
      const next = trimLastSentenceOrClause(working[0]);
      if (next === working[0]) break;
      working[0] = next;
    }
  }
  return working;
}

export async function downloadArtistA4Pdf(
  data: ArtistPageData,
  theme: ThemeMode = 'light'
): Promise<void> {
  const palette = PDF_PALETTES[theme] ?? PDF_PALETTES.light;
  const [fonts, loadedImage] = await Promise.all([
    getFontAssets(),
    data.pictureUrl ? loadImageForPdf(data.pictureUrl, palette.bgHex) : Promise.resolve(null),
  ]);

  const measureDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const hasMeasureFonts = registerEditorialFonts(measureDoc, fonts);

  let bioParagraphs = (data.biography || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  let newsStories = (data.latestNews ?? []).filter(
    (s) => Array.isArray(s.paragraphs) && s.paragraphs.length > 0
  );

  const measureWith = (
    bio: string[],
    news: NewsStory[],
    scale: PdfLayoutScale
  ): LayoutMeasurement =>
    renderSinglePageDocument({
      doc: measureDoc,
      hasCustomFonts: hasMeasureFonts,
      data,
      loadedImage,
      bioParagraphs: bio,
      newsStories: news,
      scale,
      palette,
      draw: false,
    });

  let activeScale = STANDARD_SCALE;
  let measurement = measureWith(bioParagraphs, newsStories, activeScale);

  // If the biography alone doesn't leave room on Page 1, switch to compact scale and condense only if strictly needed
  if (
    measurement.bioOverflow ||
    (newsStories.length > 0 && measurement.newsAvailableColHeight < 55)
  ) {
    activeScale = COMPACT_SCALE;
    measurement = measureWith(bioParagraphs, newsStories, activeScale);
    if (
      measurement.bioOverflow ||
      (newsStories.length > 0 && measurement.newsAvailableColHeight < 55)
    ) {
      bioParagraphs = condenseBiographyIfNeeded(
        (b) => measureWith(b, newsStories, activeScale),
        bioParagraphs,
        newsStories.length > 0
      );
      measurement = measureWith(bioParagraphs, newsStories, activeScale);
    }
  }

  // If Latest News would spread onto a second page, summarize its contents so it fits cleanly on Page 1
  if (!measurement.fitsOnOnePage && newsStories.length > 0) {
    const availColMm = Math.max(40, measurement.newsAvailableColHeight);
    const totalColHeightMm = availColMm * 2;
    const overheadMm = newsStories.length * (activeScale.newsStoryGap + 5) + 14;
    const usableLines = Math.max(
      newsStories.length * 4,
      Math.floor((totalColHeightMm - overheadMm) / activeScale.newsLineH)
    );
    const wordsPerLine = activeScale === STANDARD_SCALE ? 7.8 : 8.4;
    const maxWordsPerStory = Math.max(
      30,
      Math.min(115, Math.floor((usableLines * wordsPerLine) / newsStories.length))
    );

    const serverSummarized = await requestServerNewsSummary(
      data.artistName,
      newsStories,
      maxWordsPerStory
    );
    if (serverSummarized) {
      newsStories = serverSummarized;
      measurement = measureWith(bioParagraphs, newsStories, activeScale);
    }

    // Try compact scale if standard scale was just slightly tight after AI summary
    if (!measurement.fitsOnOnePage && activeScale !== COMPACT_SCALE) {
      const compactMeasure = measureWith(bioParagraphs, newsStories, COMPACT_SCALE);
      if (compactMeasure.fitsOnOnePage) {
        activeScale = COMPACT_SCALE;
        measurement = compactMeasure;
      }
    }

    // Final deterministic sentence-level fit guarantee so Page 1 NEVER overflows
    if (!measurement.fitsOnOnePage) {
      activeScale = COMPACT_SCALE;
      newsStories = condenseStoriesDeterministically(
        (n) => measureWith(bioParagraphs, n, activeScale),
        newsStories
      );
    }
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const hasCustomFonts = registerEditorialFonts(doc, fonts);

  renderSinglePageDocument({
    doc,
    hasCustomFonts,
    data,
    loadedImage,
    bioParagraphs,
    newsStories,
    scale: activeScale,
    palette,
    draw: true,
  });

  const safeSlug = data.artistName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  doc.save(`${safeSlug || 'artist'}-musicprobe-a4.pdf`);
}
