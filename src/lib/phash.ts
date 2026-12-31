/**
 * Perceptual Difference Hash (dHash, 64-bit) & Hamming Distance utilities.
 * Works identically in browser (HTML5 Canvas) and Node.js (via raw grayscale pixels).
 */

/**
 * Computes a 64-bit dHash (16 lowercase hex chars) from a 9x8 (72-pixel) grayscale buffer.
 * Each row compares pixel[x] > pixel[x+1] for x in 0..7 across y in 0..7.
 */
export function dHashFromGrayscale9x8(pixels: Uint8Array | Uint8ClampedArray | number[]): string {
  if (pixels.length < 72) {
    throw new Error(`Expected 72 grayscale values (9x8), got ${pixels.length}`);
  }
  let hex = "";
  for (let row = 0; row < 8; row++) {
    let byte = 0;
    for (let col = 0; col < 8; col++) {
      const left = pixels[row * 9 + col];
      const right = pixels[row * 9 + col + 1];
      byte = (byte << 1) | (left > right ? 1 : 0);
    }
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

/**
 * Computes Hamming distance between two equal-length hex hashes (0 = identical).
 */
export function hammingDistance(hashA: string, hashB: string): number {
  const a = hashA.trim().toLowerCase();
  const b = hashB.trim().toLowerCase();
  if (!a || !b || a.length !== b.length) {
    return 64;
  }
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    const valA = parseInt(a[i], 16);
    const valB = parseInt(b[i], 16);
    if (Number.isNaN(valA) || Number.isNaN(valB)) return 64;
    let xor = valA ^ valB;
    while (xor > 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }
  return distance;
}

export function hashSimilarityPercent(hashA: string, hashB: string): number {
  const bits = Math.max(hashA.trim().length * 4, 64);
  const dist = hammingDistance(hashA, hashB);
  const clamped = Math.max(0, Math.min(bits, dist));
  return Number((((bits - clamped) / bits) * 100).toFixed(1));
}

export interface HashMatchResult<T extends { phash?: string | null; sha256?: string | null }> {
  item: T;
  exactShaMatch: boolean;
  hammingDistance: number;
  similarityPercent: number;
  confidence: "exact" | "very_high" | "likely_modified" | "weak";
}

export function matchArchiveHashes<T extends { phash?: string | null; sha256?: string | null }>(
  queryPhash: string | null | undefined,
  querySha256: string | null | undefined,
  candidates: T[],
  maxDistance = 16
): HashMatchResult<T>[] {
  const results: HashMatchResult<T>[] = [];
  for (const item of candidates) {
    const exactShaMatch = Boolean(
      querySha256 &&
        item.sha256 &&
        querySha256.toLowerCase() === item.sha256.toLowerCase()
    );
    const dist =
      queryPhash && item.phash ? hammingDistance(queryPhash, item.phash) : 64;

    if (!exactShaMatch && dist > maxDistance) continue;

    let confidence: HashMatchResult<T>["confidence"] = "weak";
    if (exactShaMatch || dist === 0) confidence = "exact";
    else if (dist <= 6) confidence = "very_high";
    else if (dist <= 12) confidence = "likely_modified";

    results.push({
      item,
      exactShaMatch,
      hammingDistance: exactShaMatch ? 0 : dist,
      similarityPercent: exactShaMatch
        ? 100
        : hashSimilarityPercent(queryPhash || "", item.phash || ""),
      confidence,
    });
  }
  return results.sort(
    (a, b) =>
      Number(b.exactShaMatch) - Number(a.exactShaMatch) ||
      a.hammingDistance - b.hammingDistance
  );
}

/**
 * Browser-side helper: computes real 64-bit dHash via offscreen HTML5 Canvas.
 */
export async function computeBrowserDHash(
  source: HTMLImageElement | HTMLCanvasElement | ImageBitmap
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 9;
  canvas.height = 8;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not acquire 2D canvas context");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, 9, 8);
  const { data } = ctx.getImageData(0, 0, 9, 8);
  const gray = new Uint8Array(72);
  for (let i = 0; i < 72; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    gray[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }
  return dHashFromGrayscale9x8(gray);
}

/**
 * Browser-side helper: computes real SHA-256 hex digest using Web Crypto API.
 */
export async function computeBrowserSha256(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
