/**
 * High-DPI (2x Retina) HTML5 Canvas Share Card generator for CHT Fact Checker.
 *
 * Awaits `document.fonts.ready` so `Anek Bangla` renders with crisp Bengali
 * conjuncts, proper word-wrapping, and 64px safe margins across all 3 templates
 * and 2 aspect ratios (Square 1080×1080 and Landscape 1200×630).
 */

import type { Locale } from "@/lib/constants";
import { VERDICT_STYLE_MAP } from "@/lib/editorial-data";
import type { EditorialFactCheck } from "@/lib/editorial-types";

export type ShareCardTemplate = "dark_photo" | "split_paper" | "whatsapp_alert";
export type ShareCardRatio = "square" | "landscape";

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }
  if (lines.length < maxLines && current) {
    // Check if overflowed remaining words
    const consumedCount = lines.join(" ").split(/\s+/).filter(Boolean).length;
    const remainder = words.slice(consumedCount).join(" ");
    if (remainder && ctx.measureText(remainder).width > maxWidth) {
      let clipped = remainder;
      while (clipped.length > 4 && ctx.measureText(`${clipped}…`).width > maxWidth) {
        clipped = clipped.slice(0, -1);
      }
      lines.push(`${clipped.trim()}…`);
    } else if (remainder) {
      lines.push(remainder);
    } else {
      lines.push(current);
    }
  }
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawShieldMonogram(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  bgColor: string,
  textColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 44;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(22, 2);
  ctx.lineTo(4, 9.5);
  ctx.lineTo(4, 22.5);
  ctx.bezierCurveTo(4, 34.4, 11.7, 42.6, 22, 46);
  ctx.bezierCurveTo(32.3, 42.6, 40, 34.4, 40, 22.5);
  ctx.lineTo(40, 9.5);
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = '800 12px "Inter", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CHT", 22, 24);
  ctx.restore();
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > targetRatio) {
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export async function renderShareCardCanvas(
  canvas: HTMLCanvasElement,
  item: EditorialFactCheck,
  options: {
    template: ShareCardTemplate;
    ratio: ShareCardRatio;
    locale: Locale;
  }
): Promise<void> {
  // Strictly wait for Anek Bangla webfont before measuring/drawing text
  if (typeof document !== "undefined" && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('700 48px "Anek Bangla"'),
        document.fonts.load('600 32px "Anek Bangla"'),
        document.fonts.load('400 28px "Anek Bangla"'),
        document.fonts.load('800 36px "Inter"'),
      ]);
      await document.fonts.ready;
    } catch {
      // proceed gracefully
    }
  }

  const W = options.ratio === "square" ? 1080 : 1200;
  const H = options.ratio === "square" ? 1080 : 630;
  const SCALE = 2; // 2x Retina backing buffer

  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const isSq = options.ratio === "square";
  const isBn = options.locale === "bn";
  const style = VERDICT_STYLE_MAP[item.verdictGroup];
  const margin = isSq ? 64 : 52;
  const contentW = W - margin * 2;
  const headline = isBn ? item.titleBn : item.titleEn;
  const claimText = isBn ? item.claimedTextBn : item.claimedTextEn;
  const truthText = isBn ? item.quickTruthBn : item.quickTruthEn;
  const fontFam = '"Anek Bangla", "Inter", system-ui, sans-serif';
  const verdictLabel = isBn ? style.labelBn : style.shortEn;

  if (options.template === "dark_photo") {
    ctx.fillStyle = "#0B1120";
    ctx.fillRect(0, 0, W, H);

    const img = await loadImage(item.coverImageUrl);
    if (img) {
      ctx.save();
      if (item.isSensitive) {
        ctx.filter = "blur(18px)";
      }
      drawCoverImage(ctx, img, W, H);
      ctx.restore();
    }

    // Editorial dark gradient scrim
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "rgba(11, 17, 32, 0.55)");
    grad.addColorStop(0.45, "rgba(11, 17, 32, 0.72)");
    grad.addColorStop(1, "rgba(11, 17, 32, 0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Top-left institutional badge
    drawShieldMonogram(ctx, margin, margin - 6, 46, "#0F4C5C", "#FFFFFF");
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${isSq ? 24 : 21}px ${fontFam}`;
    ctx.fillText(isBn ? "সিএইচটি ফ্যাক্ট চেকার" : "CHT FACT CHECKER", margin + 60, margin + 2);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `600 13px "Inter", sans-serif`;
    ctx.fillText("EDITORIAL DESK", margin + 60, margin + 28);

    // Framed angled rubber-stamp verdict badge
    ctx.save();
    ctx.translate(W - margin - 135, isSq ? 210 : 120);
    ctx.rotate(-0.14);
    const stampText = isBn ? style.stampBn : style.shortEn;
    ctx.font = `800 ${isSq ? 42 : 34}px ${fontFam}`;
    const sw = Math.max(220, ctx.measureText(stampText).width + 54);
    const sh = isSq ? 82 : 68;
    drawRoundedRect(ctx, -sw / 2, -sh / 2, sw, sh, 12);
    ctx.fillStyle = "rgba(185, 28, 28, 0.22)";
    if (item.verdictGroup !== "FALSE") {
      ctx.fillStyle = "rgba(15, 76, 92, 0.35)";
    }
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = item.verdictGroup === "FALSE" ? "#EF4444" : style.hexBorder;
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(stampText, 0, 2);
    ctx.restore();

    // Headline + Quick Truth
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const headlineSize = isSq ? 52 : 38;
    ctx.font = `800 ${headlineSize}px ${fontFam}`;
    ctx.fillStyle = "#FFFFFF";
    const hLines = wrapTextLines(ctx, headline, contentW, isSq ? 4 : 3);
    const hLineH = headlineSize * 1.24;

    const truthSize = isSq ? 27 : 21;
    ctx.font = `500 ${truthSize}px ${fontFam}`;
    const tLines = wrapTextLines(
      ctx,
      `${isBn ? "আসল সত্য:" : "Quick Truth:"} ${truthText}`,
      contentW - 40,
      isSq ? 4 : 2
    );
    const tLineH = truthSize * 1.5;
    const footerH = isSq ? 88 : 66;
    const truthBoxH = tLines.length * tLineH + 44;
    const truthBoxY = H - footerH - 34 - truthBoxH;
    const headlineY = truthBoxY - 30 - hLines.length * hLineH;

    // Accent bar above headline
    ctx.fillStyle = item.verdictGroup === "FALSE" ? "#EF4444" : style.hexBorder;
    drawRoundedRect(ctx, margin, headlineY - 22, 92, 8, 4);
    ctx.fill();

    ctx.font = `800 ${headlineSize}px ${fontFam}`;
    ctx.fillStyle = "#FFFFFF";
    hLines.forEach((line, i) => {
      ctx.fillText(line, margin, headlineY + i * hLineH);
    });

    // Translucent Quick Truth box
    drawRoundedRect(ctx, margin, truthBoxY, contentW, truthBoxH, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#6EE7B7";
    drawRoundedRect(ctx, margin, truthBoxY, 8, truthBoxH, 4);
    ctx.fill();

    ctx.font = `500 ${truthSize}px ${fontFam}`;
    ctx.fillStyle = "#F3F4F6";
    tLines.forEach((line, i) => {
      ctx.fillText(line, margin + 24, truthBoxY + 20 + i * tLineH);
    });

    // Footer bar
    ctx.fillStyle = "#0F4C5C";
    ctx.fillRect(0, H - footerH, W, footerH);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `600 ${isSq ? 20 : 17}px "Inter", ${fontFam}`;
    ctx.textBaseline = "middle";
    ctx.fillText(`Verified via ${item.sourceOutlet}`, margin, H - footerH / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillText("chtrumorscanner.jumphul.com", W - margin, H - footerH / 2);
    return;
  }

  if (options.template === "split_paper") {
    ctx.fillStyle = "#FAF9F6";
    ctx.fillRect(0, 0, W, H);

    // Subtle hairline editorial frame
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Verdict pill
    ctx.font = `800 ${isSq ? 24 : 20}px ${fontFam}`;
    const pillText = `● ${verdictLabel.toUpperCase()}`;
    const pw = ctx.measureText(pillText).width + 44;
    const ph = isSq ? 50 : 42;
    drawRoundedRect(ctx, margin, margin, pw, ph, 25);
    ctx.fillStyle = style.hexBg;
    ctx.fill();
    ctx.strokeStyle = style.hexBorder;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = style.hexText;
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, margin + 22, margin + ph / 2 + 1);

    // Outlet tag right
    ctx.textAlign = "right";
    ctx.fillStyle = "#4B5563";
    ctx.font = `600 ${isSq ? 20 : 16}px "Inter", ${fontFam}`;
    ctx.fillText(item.sourceOutlet, W - margin, margin + ph / 2);

    // Headline
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const hSize = isSq ? 50 : 34;
    ctx.font = `800 ${hSize}px ${fontFam}`;
    ctx.fillStyle = "#111827";
    const hLines = wrapTextLines(ctx, headline, contentW, isSq ? 3 : 2);
    const hY = margin + ph + (isSq ? 36 : 22);
    hLines.forEach((line, i) => {
      ctx.fillText(line, margin, hY + i * hSize * 1.25);
    });

    const footerH = isSq ? 106 : 74;
    const splitTop = hY + hLines.length * hSize * 1.25 + (isSq ? 42 : 24);
    const availH = H - footerH - 36 - splitTop;

    if (isSq) {
      const boxH = Math.floor((availH - 24) / 2);
      // CLAIM BOX (Red)
      drawRoundedRect(ctx, margin, splitTop, contentW, boxH, 16);
      ctx.fillStyle = "#FEF2F2";
      ctx.fill();
      ctx.strokeStyle = "#FCA5A5";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#B91C1C";
      ctx.font = `800 22px ${fontFam}`;
      ctx.fillText(isBn ? "✕ ভাইরাল দাবি:" : "✕ THE CLAIM:", margin + 28, splitTop + 24);
      ctx.fillStyle = "#1F2937";
      ctx.font = `500 27px ${fontFam}`;
      wrapTextLines(ctx, claimText, contentW - 56, 3).forEach((line, i) => {
        ctx.fillText(line, margin + 28, splitTop + 62 + i * 38);
      });

      // FACT BOX (Green)
      const fy = splitTop + boxH + 24;
      drawRoundedRect(ctx, margin, fy, contentW, boxH, 16);
      ctx.fillStyle = "#ECFDF5";
      ctx.fill();
      ctx.strokeStyle = "#6EE7B7";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#047857";
      ctx.font = `800 22px ${fontFam}`;
      ctx.fillText(isBn ? "✓ আসল সত্য:" : "✓ THE TRUTH:", margin + 28, fy + 24);
      ctx.fillStyle = "#064E3B";
      ctx.font = `600 27px ${fontFam}`;
      wrapTextLines(ctx, truthText, contentW - 56, 3).forEach((line, i) => {
        ctx.fillText(line, margin + 28, fy + 62 + i * 38);
      });
    } else {
      // Landscape side-by-side split
      const halfW = (contentW - 24) / 2;
      drawRoundedRect(ctx, margin, splitTop, halfW, availH, 14);
      ctx.fillStyle = "#FEF2F2";
      ctx.fill();
      ctx.strokeStyle = "#FCA5A5";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#B91C1C";
      ctx.font = `800 18px ${fontFam}`;
      ctx.fillText(isBn ? "✕ ভাইরাল দাবি" : "✕ THE CLAIM", margin + 22, splitTop + 20);
      ctx.fillStyle = "#1F2937";
      ctx.font = `500 21px ${fontFam}`;
      wrapTextLines(ctx, claimText, halfW - 44, 5).forEach((line, i) => {
        ctx.fillText(line, margin + 22, splitTop + 52 + i * 30);
      });

      const rx = margin + halfW + 24;
      drawRoundedRect(ctx, rx, splitTop, halfW, availH, 14);
      ctx.fillStyle = "#ECFDF5";
      ctx.fill();
      ctx.strokeStyle = "#6EE7B7";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#047857";
      ctx.font = `800 18px ${fontFam}`;
      ctx.fillText(isBn ? "✓ আসল সত্য" : "✓ THE TRUTH", rx + 22, splitTop + 20);
      ctx.fillStyle = "#064E3B";
      ctx.font = `600 21px ${fontFam}`;
      wrapTextLines(ctx, truthText, halfW - 44, 5).forEach((line, i) => {
        ctx.fillText(line, rx + 22, splitTop + 52 + i * 30);
      });
    }

    // Institutional Deep Teal Footer
    ctx.fillStyle = "#0F4C5C";
    ctx.fillRect(0, H - footerH, W, footerH);
    drawShieldMonogram(ctx, margin, H - footerH + (footerH - 48) / 2, 48, "#FFFFFF", "#0F4C5C");
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${isSq ? 24 : 20}px "Inter", ${fontFam}`;
    ctx.fillText("CHT FACT CHECKER", margin + 62, H - footerH / 2 - (isSq ? 8 : 0));
    if (isSq) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.font = `500 16px ${fontFam}`;
      ctx.fillText("chtrumorscanner.jumphul.com", margin + 62, H - footerH / 2 + 18);
    }

    // Minimal crisp social dots
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = `700 ${isSq ? 16 : 14}px "Inter", sans-serif`;
    ctx.fillText("SHARE • VERIFY • STOP RUMORS", W - margin, H - footerH / 2);
    return;
  }

  // Template 3: Minimal Urgent WhatsApp Alert Card (high contrast, compression-safe)
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  const bannerH = isSq ? 150 : 108;
  ctx.fillStyle = style.hexText;
  ctx.fillRect(0, 0, W, bannerH);

  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${isSq ? 30 : 24}px ${fontFam}`;
  ctx.fillText(
    isBn ? `সতর্কতা • যাচাইকৃত ফলাফল: ${verdictLabel}` : `ALERT • VERDICT: ${style.shortEn}`,
    margin,
    bannerH / 2
  );

  // Headline ultra legible
  ctx.textBaseline = "top";
  ctx.fillStyle = "#111827";
  const wHSize = isSq ? 56 : 40;
  ctx.font = `800 ${wHSize}px ${fontFam}`;
  const whLines = wrapTextLines(ctx, headline, contentW, isSq ? 4 : 3);
  let cy = bannerH + (isSq ? 54 : 32);
  whLines.forEach((line) => {
    ctx.fillText(line, margin, cy);
    cy += wHSize * 1.28;
  });

  // Bold divider
  cy += isSq ? 24 : 14;
  ctx.fillStyle = "#0F4C5C";
  ctx.fillRect(margin, cy, contentW, 6);
  cy += isSq ? 34 : 22;

  ctx.fillStyle = "#047857";
  ctx.font = `800 ${isSq ? 28 : 22}px ${fontFam}`;
  ctx.fillText(isBn ? "আসল সত্য (শেয়ার করার আগে জানুন):" : "QUICK TRUTH:", margin, cy);
  cy += isSq ? 46 : 34;

  ctx.fillStyle = "#111827";
  const wtSize = isSq ? 34 : 25;
  ctx.font = `600 ${wtSize}px ${fontFam}`;
  wrapTextLines(ctx, truthText, contentW, isSq ? 5 : 3).forEach((line) => {
    ctx.fillText(line, margin, cy);
    cy += wtSize * 1.4;
  });

  const wFootH = isSq ? 96 : 68;
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, H - wFootH, W, wFootH);
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${isSq ? 22 : 18}px ${fontFam}`;
  ctx.fillText(
    isBn ? `সিএইচটি ফ্যাক্ট চেকার • সূত্র: ${item.sourceOutlet}` : `CHT Fact Checker • Source: ${item.sourceOutlet}`,
    margin,
    H - wFootH / 2
  );
  ctx.textAlign = "right";
  ctx.fillStyle = "#6EE7B7";
  ctx.font = `700 ${isSq ? 18 : 15}px "Inter", sans-serif`;
  ctx.fillText("chtrumorscanner.jumphul.com", W - margin, H - wFootH / 2);
}

export function formatShareSummary(item: EditorialFactCheck, locale: Locale, siteOrigin?: string): string {
  const base = (siteOrigin || "https://chtrumorscanner.jumphul.com").replace(/\/+$/, "");
  const link = `${base}/fact-checks/${item.slug}`;
  const style = VERDICT_STYLE_MAP[item.verdictGroup];
  if (locale === "bn") {
    return [
      `[${style.labelBn}] ${item.titleBn}`,
      "",
      `ভাইরাল দাবি: ${item.claimedTextBn}`,
      `আসল সত্য: ${item.quickTruthBn}`,
      `সূত্র: ${item.sourceOutlet}`,
      `বিস্তারিত: ${link}`,
    ].join("\n");
  }
  return [
    `[${style.shortEn}] ${item.titleEn}`,
    "",
    `Claim: ${item.claimedTextEn}`,
    `Fact: ${item.quickTruthEn}`,
    `Source: ${item.sourceOutlet}`,
    `Read more: ${link}`,
  ].join("\n");
}
