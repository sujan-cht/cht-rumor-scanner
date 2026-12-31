import { describe, expect, it } from "vitest";
import {
  generateClaimReviewBundle,
  generateClaimReviewJsonLd,
} from "@/lib/claim-review";
import {
  dHashFromGrayscale9x8,
  hammingDistance,
  hashSimilarityPercent,
  matchArchiveHashes,
} from "@/lib/phash";
import { escapeCsvCell, safeJsonForScriptTag, stripHtmlToText } from "@/lib/sanitize";
import { isPrivateOrReservedIp, validateUrlSyntax } from "@/lib/ssrf";
import {
  clusterNarratives,
  detectChtDistricts,
  hybridSimilarity,
  jaccardSimilarity,
  normalizeText,
  tokenize,
} from "@/lib/text-similarity";

describe("Unicode Bangla/English normalization & narrative clustering", () => {
  it("normalizes Bangla punctuation (danda), NFC, and English case", () => {
    const raw = "রাঙ্গামাটিতে জরুরি বিজ্ঞপ্তি। Breaking News: https://example.com/a! ";
    const norm = normalizeText(raw);
    expect(norm).toContain("রাঙ্গামাটিতে");
    expect(norm).toContain("breaking news");
    expect(norm).not.toContain("https");
    expect(norm).not.toContain("।");
  });

  it("removes Bangla and English stopwords during tokenization", () => {
    const tokens = tokenize("এবং রাঙ্গামাটি জেলায় একটি নতুন সংবাদ প্রকাশিত হয়েছে the news in Rangamati");
    expect(tokens).not.toContain("এবং");
    expect(tokens).not.toContain("একটি");
    expect(tokens).not.toContain("the");
    expect(tokens).toContain("রাঙ্গামাটি");
    expect(tokens).toContain("rangamati");
  });

  it("computes high similarity for duplicate Bangla/English headlines", () => {
    const a = "খাগড়াছড়িতে সড়ক অবরোধের ভুয়া ফটোকার্ড ভাইরাল";
    const b = "খাগড়াছড়িতে সড়ক অবরোধের ভুয়া ফটোকার্ড সামাজিক মাধ্যমে ভাইরাল";
    expect(jaccardSimilarity(a, b)).toBeGreaterThan(0.5);
    expect(hybridSimilarity(a, b)).toBeGreaterThan(0.6);
  });

  it("clusters matching narratives and flags multi-source spikes", () => {
    const clusters = clusterNarratives(
      [
        { id: "1", text: "Rangamati bridge closure rumor spreads online", source: "Feed A" },
        { id: "2", text: "Rangamati bridge closure rumor spreads across Facebook", source: "Feed B" },
        { id: "3", text: "Bandarban weather forecast expects clear skies", source: "Feed C" },
      ],
      0.34
    );
    expect(clusters.length).toBe(2);
    const spike = clusters.find((c) => c.size === 2);
    expect(spike?.isSpike).toBe(true);
    expect(spike?.uniqueSources).toBe(2);
  });

  it("detects CHT districts bilingually", () => {
    expect(detectChtDistricts("সাজেক ও রাঙ্গামাটিতে পর্যটন")).toContain("rangamati");
    expect(detectChtDistricts("Report from Dighinala, Khagrachhari")).toContain("khagrachhari");
    expect(detectChtDistricts("বান্দরবানের রুমা উপজেলা")).toContain("bandarban");
  });
});

describe("Perceptual hash (dHash) & Hamming distance matching", () => {
  it("computes deterministic 64-bit dHash (16 hex chars)", () => {
    // Strictly increasing left-to-right gradient -> all left > right comparisons false (0)
    const rising = new Uint8Array(72);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 9; c++) {
        rising[r * 9 + c] = c * 25;
      }
    }
    expect(dHashFromGrayscale9x8(rising)).toBe("0000000000000000");

    // Strictly decreasing left-to-right -> all 1s (ff...)
    const falling = new Uint8Array(72);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 9; c++) {
        falling[r * 9 + c] = (8 - c) * 25;
      }
    }
    expect(dHashFromGrayscale9x8(falling)).toBe("ffffffffffffffff");
  });

  it("computes exact Hamming distance and similarity percentage", () => {
    expect(hammingDistance("0000000000000000", "0000000000000000")).toBe(0);
    expect(hammingDistance("0000000000000000", "000000000000000f")).toBe(4);
    expect(hammingDistance("0000000000000000", "ffffffffffffffff")).toBe(64);
    expect(hashSimilarityPercent("0000000000000000", "0000000000000000")).toBe(100);
    expect(hashSimilarityPercent("0000000000000000", "000000000000000f")).toBe(93.8);
  });

  it("ranks exact SHA-256 and close perceptual matches ahead of distant hashes", () => {
    const candidates = [
      { id: "far", phash: "ffffffffffffffff", sha256: "a".repeat(64) },
      { id: "near", phash: "0000000000000003", sha256: "b".repeat(64) },
      { id: "exact", phash: "1234567890abcdef", sha256: "c".repeat(64) },
    ];
    const results = matchArchiveHashes("0000000000000000", "c".repeat(64), candidates, 10);
    expect(results.length).toBe(2);
    expect(results[0].item.id).toBe("exact");
    expect(results[0].exactShaMatch).toBe(true);
    expect(results[1].item.id).toBe("near");
    expect(results[1].hammingDistance).toBe(2);
  });
});

describe("SSRF URL validator", () => {
  it("blocks private, loopback, link-local, and IPv6 internal addresses", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.12.1")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.10")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIp("fd00::1")).toBe(true);
    expect(isPrivateOrReservedIp("93.184.216.34")).toBe(false);
  });

  it("blocks unsafe schemes, credentials, localhost, numeric IPs, and non-web ports", () => {
    expect(validateUrlSyntax("http://localhost:3000/api").safe).toBe(false);
    expect(validateUrlSyntax("http://127.0.0.1/admin").safe).toBe(false);
    expect(validateUrlSyntax("http://169.254.169.254/latest/meta-data").safe).toBe(false);
    expect(validateUrlSyntax("http://2130706433/").safe).toBe(false);
    expect(validateUrlSyntax("file:///etc/passwd").safe).toBe(false);
    expect(validateUrlSyntax("https://user:pass@example.com").safe).toBe(false);
    expect(validateUrlSyntax("https://example.com:6379/").safe).toBe(false);
    expect(validateUrlSyntax("http://router.local/").safe).toBe(false);
    expect(validateUrlSyntax("https://rumorscanner.com/feed").safe).toBe(true);
  });
});

describe("ClaimReview JSON-LD generator & sanitization helpers", () => {
  it("generates valid Schema.org ClaimReview JSON-LD", () => {
    const ld = generateClaimReviewJsonLd({
      slug: "demo-test",
      titleBn: "নমুনা যাচাই",
      titleEn: "Sample Check",
      claimedTextBn: "নমুনা দাবি",
      claimedTextEn: "Sample Claim",
      verdict: "FAKE_PHOTOCARD",
      firstPublishedAt: "2026-12-30T00:00:00.000Z",
      lastUpdatedAt: "2026-12-31T00:00:00.000Z",
      spreadSources: ["Demo Social Page"],
      siteUrl: "https://cht.example.org",
      locale: "en",
    });

    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("ClaimReview");
    expect(ld.reviewRating.ratingValue).toBe(1);
    expect(ld.reviewRating.alternateName).toBe("Fake Photocard");
    expect(ld.url).toBe("https://cht.example.org/fact-checks/demo-test");
    expect(ld.inLanguage).toBe("en");
  });

  it("bundles ClaimReviews into an ItemList and escapes script breakouts", () => {
    const bundle = generateClaimReviewBundle([
      {
        slug: "one",
        titleBn: "এক",
        titleEn: "One",
        claimedTextBn: "দাবি",
        claimedTextEn: "Claim </script><script>alert(1)</script>",
        verdict: "TRUE",
        firstPublishedAt: "2026-12-30T00:00:00.000Z",
        locale: "en",
      },
    ]);
    expect(bundle["@type"]).toBe("ItemList");
    expect(bundle.numberOfItems).toBe(1);
    const serialized = safeJsonForScriptTag(bundle);
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
  });

  it("neutralizes CSV formula injection and strips HTML tags", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe('"\'=CMD|\' /C calc\'!A0"');
    expect(escapeCsvCell("safe text")).toBe('"safe text"');
    expect(stripHtmlToText('<p>Hello <script>alert(1)</script><b>World</b></p>')).toBe("Hello World");
    expect(stripHtmlToText("&lt;p&gt;Sample RSS excerpt&lt;/p&gt;")).toBe("Sample RSS excerpt");
  });
});
