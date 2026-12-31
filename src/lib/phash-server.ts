import crypto from "node:crypto";
import sharp from "sharp";
import { dHashFromGrayscale9x8 } from "./phash";

export function computeServerSha256(input: Buffer | string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/**
 * Computes real 64-bit dHash from an image Buffer using Sharp.
 * Returns null if the buffer is not a decodable image.
 */
export async function computeServerDHash(buffer: Buffer): Promise<string | null> {
  try {
    const { data, info } = await sharp(buffer)
      .rotate()
      .resize(9, 8, { fit: "fill", kernel: sharp.kernel.lanczos3 })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (info.channels === 1 && data.length >= 72) {
      return dHashFromGrayscale9x8(data);
    }
    const stride = info.channels;
    const gray = new Uint8Array(72);
    for (let i = 0; i < 72; i++) {
      gray[i] = data[i * stride];
    }
    return dHashFromGrayscale9x8(gray);
  } catch {
    return null;
  }
}
