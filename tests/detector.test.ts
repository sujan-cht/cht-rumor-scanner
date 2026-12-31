import { describe, expect, it } from "vitest";
import {
  analyzeClaimContent,
  analyzeUrlRisk,
  detectDistrictsEnhanced,
  normalizeForDetection,
} from "@/lib/hate-disinfo-detector";

describe("Handbook-grounded CHT hate-speech & disinformation detector", () => {
  it("normalizes Bengali spelling variants, zero-width chars, and repeated elongation", () => {
    const raw = "রাঙামাটি\u200Bতে খাগরাছড়ি ও পাহাড় ভুুুয়া জ.ঙ্গি";
    const norm = normalizeForDetection(raw);
    expect(norm).toContain("রাঙ্গামাটি");
    expect(norm).toContain("খাগড়াছড়ি");
    expect(norm).toContain("পাহাড়");
    expect(norm).toContain("ভুয়া");
  });

  it("keeps neutral CHT news low-risk without false-positive auto-alerts", () => {
    const res = analyzeClaimContent(
      "রাঙ্গামাটির কাপ্তাই হ্রদে পর্যটকদের ভ্রমণের নতুন সময়সূচি ঘোষণা করেছে জেলা প্রশাসন।"
    );
    expect(res.matchedDistricts).toContain("rangamati");
    expect(res.riskScore).toBeLessThan(20);
    expect(res.requiresAutoAlert).toBe(false);
    expect(res.alertLevel).toBe("none");
  });

  it("flags anti-Indigenous hate speech & incitement targeting CHT communities as critical auto-alert", () => {
    const res = analyzeClaimContent(
      "সব পাহাড়ি জুম্ম দেশদ্রোহী, এদের এখনই পাহাড় ছাড়ো এবং বয়কট কর! সবাইকে জানান, ডিলিট হওয়ার আগে শেয়ার করুন।"
    );
    expect(res.requiresAutoAlert).toBe(true);
    expect(res.alertLevel).toBe("critical");
    expect(res.disorderType).toBe("hate_speech");
    expect(res.manipulationTactics).toContain("dehumanization");
    expect(res.manipulationTactics).toContain("emotional_incitement");
    expect(res.manipulationTactics).toContain("urgency_chain");
    expect(res.matchedTargets.length).toBeGreaterThan(0);
  });

  it("detects spaced/obfuscated propaganda terms and separatist tropes", () => {
    const res = analyzeClaimContent(
      "খাগড়াছড়িতে বিদেশি ষড়যন্ত্র ও স্বাধীন জুম্মল্যান্ড বানানোর চক্রান্ত চলছে — সব কিছু ফাঁস!"
    );
    expect(res.matchedDistricts).toContain("khagrachhari");
    expect(res.riskScore).toBeGreaterThanOrEqual(48);
    expect(res.requiresAutoAlert).toBe(true);
    expect(["propaganda", "disinformation"]).toContain(res.disorderType);
    expect(res.manipulationTactics).toContain("conspiracy_framing");
  });

  it("detects malinformation/doxxing risk with phone number pattern in CHT context", () => {
    const res = analyzeClaimContent(
      "বান্দরবানের এই ব্যক্তির বাসার ঠিকানা ও ফোন নম্বর 01712345678 ফাঁস করে দিলাম, চিনে রাখুন!"
    );
    expect(res.matchedDistricts).toContain("bandarban");
    expect(res.riskScore).toBeGreaterThanOrEqual(48);
    expect(res.disorderType).toBe("malinformation");
    expect(res.manipulationTactics).toContain("doxxing_malinfo");
    expect(res.requiresAutoAlert).toBe(true);
  });

  it("detects Banglish (Romanized Bangla) propaganda cues", () => {
    const res = analyzeClaimContent(
      "Rangamati niye bideshi shorojontro cholche, ekhoni share koro sobaike janan!"
    );
    expect(res.matchedDistricts).toContain("rangamati");
    expect(res.riskScore).toBeGreaterThanOrEqual(40);
    expect(res.manipulationTactics).toContain("conspiracy_framing");
    expect(res.manipulationTactics).toContain("urgency_chain");
  });

  it("dampens alert severity when content is clearly a fact-check debunk", () => {
    const res = analyzeClaimContent(
      "ফ্যাক্ট-চেক: রাঙ্গামাটি নিয়ে বিদেশি ষড়যন্ত্রের ভাইরাল ফটোকার্ডটি ভিত্তিহীন প্রমাণিত হয়েছে — রিউমার স্ক্যানার যাচাই"
    );
    expect(res.isDebunkContext).toBe(true);
    expect(res.requiresAutoAlert).toBe(false);
  });

  it("detects CHT districts from upazila names and indigenous cues", () => {
    expect(detectDistrictsEnhanced("দীঘিনালা ও পানছড়ি")).toContain("khagrachhari");
    expect(detectDistrictsEnhanced("রুমা এবং থানচি")).toContain("bandarban");
    expect(detectDistrictsEnhanced("চাকমা ও মারমা জনগোষ্ঠী")).toContain("all_cht");
  });

  it("flags recycled foreign clip cues with First Draft false_context", () => {
    const res = analyzeClaimContent(
      "পুরোনো মিয়ানমার ও মণিপুরের ভিডিও পার্বত্য চট্টগ্রামের বলে প্রচার"
    );
    expect(res.likelySevenTypes).toContain("false_context");
    expect(res.manipulationTactics).toContain("recycled_media");
  });

  it("merges admin-editable dynamic watchlist keywords", () => {
    const res = analyzeClaimContent("রাঙ্গামাটিতে কাস্টমফ্ল্যাগশব্দ প্রচার হচ্ছে", {
      extraKeywords: [
        { term: "কাস্টমফ্ল্যাগশব্দ", category: "recurring_trope", severity: "high" },
      ],
    });
    expect(res.matchedSignals.some((s) => s.term === "কাস্টমফ্ল্যাগশব্দ")).toBe(true);
    expect(res.riskScore).toBeGreaterThanOrEqual(40);
  });
});

describe("URL impersonation & lookalike risk analyzer", () => {
  it("keeps legitimate mainstream news domain clean", () => {
    const r = analyzeUrlRisk("https://www.prothomalo.com/bangladesh/district/rangamati");
    expect(r.riskScore).toBe(0);
    expect(r.impersonationTarget).toBeNull();
    expect(r.flags.length).toBe(0);
  });

  it("flags typosquatted lookalike, disposable TLD, punycode, and IP-literal URLs", () => {
    const fake1 = analyzeUrlRisk("https://proth0malo-breaking-live.xyz/news");
    expect(fake1.impersonationTarget).toBe("prothomalo");
    expect(fake1.suspiciousTld).toBe(true);
    expect(fake1.riskScore).toBeGreaterThanOrEqual(60);

    const fake2 = analyzeUrlRisk("https://xn--prthomalo-9bb.com/story");
    expect(fake2.isPunycode).toBe(true);
    expect(fake2.riskScore).toBeGreaterThanOrEqual(35);

    const fake3 = analyzeUrlRisk("http://198.51.100.12/fake-card");
    expect(fake3.isIpLiteral).toBe(true);
    expect(fake3.riskScore).toBeGreaterThanOrEqual(35);
  });
});
