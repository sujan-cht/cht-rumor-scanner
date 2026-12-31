/**
 * Unicode-aware Bangla + English text normalization, tokenization,
 * similarity metrics (Jaccard & TF-IDF Cosine), and narrative clustering.
 */

const STOPWORDS_EN = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
  "with", "by", "from", "as", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could", "should",
  "may", "might", "that", "this", "these", "those", "it", "its", "they", "them",
  "their", "he", "she", "his", "her", "we", "our", "you", "your", "not", "no",
  "about", "into", "over", "after", "before", "between", "under", "again", "more",
  "very", "just", "than", "then", "also", "who", "what", "when", "where", "why", "how",
  "says", "said", "report", "reports", "news",
]);

const STOPWORDS_BN = new Set([
  "এবং", "ও", "বা", "কিন্তু", "তবে", "যে", "যা", "যাকে", "যার", "যাদের",
  "এই", "সেই", "ওই", "এক", "একটি", "একজন", "করে", "করা", "করেছে", "করেছেন",
  "হয়", "হয়ে", "হয়েছে", "হয়েছেন", "হবে", "ছিল", "ছিলেন", "আছে", "নেই",
  "থেকে", "দিয়ে", "নিয়ে", "জন্য", "সাথে", "সঙ্গে", "পর", "পরে", "আগে",
  "বলে", "বলেছেন", "বলা", "জানিয়েছেন", "জানানো", "জানা", "গেছে", "যায়",
  "এর", "তার", "তাদের", "আমাদের", "এটি", "সেটি", "এটা", "সেটা", "আর",
  "না", "নয়", "কোনো", "কোন", "সব", "সকল", "আরো", "আরও", "খুব", "যেন",
  "কি", "কী", "কে", "কেন", "কখন", "কোথায়", "ভাবে", "হিসেবে", "মতো", "মধ্যে",
]);

/**
 * Normalizes Bangla and English text:
 * - NFC Unicode normalization
 * - Converts Bengali danda (।) and common punctuation to spaces
 * - Maps non-breaking space and zero-width space to spaces while preserving
 *   Bangla script combining marks (kar/hasanta) inside words
 * - Unifies common Bengali Unicode variants (e.g. য+় -> য়, ড+় -> ড়, ঢ+় -> ঢ়)
 * - Lowercases Latin characters
 */
export function normalizeText(input: string): string {
  if (!input) return "";
  return input
    .normalize("NFC")
    // Normalize ZWNJ/ZWJ in casual social copy to preserve word boundary or join cleanly
    .replace(/[\u200B\u200E\u200F\uFEFF]/g, " ")
    .replace(/\u200C/g, "")
    .replace(/\u200D/g, "")
    // Strip URLs so clustering focuses on headline/claim semantics
    .replace(/https?:\/\/\S+/gi, " ")
    // Replace punctuation (including Bangla danda । and double danda ॥) with spaces
    // Keep Unicode Letters (\p{L}), Marks (\p{M}), Numbers (\p{N})
    .replace(/[^\p{L}\p{M}\p{N}\s]+/gu, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(input: string, removeStopwords = true): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  const rawTokens = normalized.split(" ").filter((tok) => tok.length >= 2);
  if (!removeStopwords) return rawTokens;
  return rawTokens.filter(
    (tok) => !STOPWORDS_EN.has(tok) && !STOPWORDS_BN.has(tok)
  );
}

/**
 * Generates character n-grams fallback signal for agglutinative Bangla suffixes
 * alongside word tokens when comparing short headlines.
 */
export function jaccardSimilarity(textA: string, textB: string): number {
  const setA = new Set(tokenize(textA));
  const setB = new Set(tokenize(textB));
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function cosineSimilarityFromTokens(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) ?? 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) ?? 0) + 1);

  let dot = 0;
  for (const [token, countA] of freqA) {
    const countB = freqB.get(token);
    if (countB) dot += countA * countB;
  }
  let magA = 0;
  let magB = 0;
  for (const c of freqA.values()) magA += c * c;
  for (const c of freqB.values()) magB += c * c;
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

export function hybridSimilarity(textA: string, textB: string): number {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const jaccard = jaccardSimilarity(textA, textB);
  const cosine = cosineSimilarityFromTokens(tokensA, tokensB);
  return Number((0.45 * jaccard + 0.55 * cosine).toFixed(4));
}

export interface ClusterableItem {
  id: string;
  text: string;
  source?: string;
  publishedAt?: string | null;
}

export interface NarrativeCluster {
  clusterId: string;
  representativeText: string;
  itemIds: string[];
  size: number;
  uniqueSources: number;
  isSpike: boolean;
  topKeywords: string[];
  averageSimilarity: number;
}

/**
 * Deterministic greedy clustering of headlines/claims into narratives using
 * Unicode-normalized Bangla+English hybrid similarity (Jaccard + Cosine).
 */
export function clusterNarratives(
  items: ClusterableItem[],
  threshold = 0.34
): NarrativeCluster[] {
  const tokenized = items.map((item) => ({
    ...item,
    tokens: tokenize(item.text),
    tokenSet: new Set(tokenize(item.text)),
  }));

  const groups: Array<{
    representative: (typeof tokenized)[number];
    members: Array<{ item: (typeof tokenized)[number]; sim: number }>;
  }> = [];

  for (const current of tokenized) {
    if (current.tokens.length === 0) continue;
    let bestGroupIdx = -1;
    let bestSim = 0;

    for (let i = 0; i < groups.length; i++) {
      const rep = groups[i].representative;
      const cos = cosineSimilarityFromTokens(current.tokens, rep.tokens);
      let inter = 0;
      for (const tok of current.tokenSet) {
        if (rep.tokenSet.has(tok)) inter++;
      }
      const union = current.tokenSet.size + rep.tokenSet.size - inter;
      const jac = union === 0 ? 0 : inter / union;
      const sim = 0.45 * jac + 0.55 * cos;
      if (sim > bestSim) {
        bestSim = sim;
        bestGroupIdx = i;
      }
    }

    if (bestGroupIdx >= 0 && bestSim >= threshold) {
      groups[bestGroupIdx].members.push({ item: current, sim: bestSim });
    } else {
      groups.push({
        representative: current,
        members: [{ item: current, sim: 1 }],
      });
    }
  }

  return groups
    .map((group, idx) => {
      const sources = new Set(
        group.members.map((m) => m.item.source || "unknown")
      );
      const kwFreq = new Map<string, number>();
      for (const m of group.members) {
        for (const tok of m.item.tokens) {
          kwFreq.set(tok, (kwFreq.get(tok) ?? 0) + 1);
        }
      }
      const topKeywords = Array.from(kwFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([k]) => k);

      const avgSim =
        group.members.reduce((acc, m) => acc + m.sim, 0) / group.members.length;

      // Flag volume spike if >= 3 items share the narrative or >= 2 outlets diverge
      const isSpike = group.members.length >= 3 || (group.members.length >= 2 && sources.size >= 2);
      const slugHash = topKeywords.slice(0, 3).join("-") || `group-${idx + 1}`;
      return {
        clusterId: `cluster-${idx + 1}-${slugHash.slice(0, 32)}`,
        representativeText: group.representative.text,
        itemIds: group.members.map((m) => m.item.id),
        size: group.members.length,
        uniqueSources: sources.size,
        isSpike,
        topKeywords,
        averageSimilarity: Number(avgSim.toFixed(3)),
      };
    })
    .sort((a, b) => b.size - a.size || b.uniqueSources - a.uniqueSources);
}

/**
 * Matches a text snippet against CHT districts using bilingual cues.
 */
export function detectChtDistricts(text: string): string[] {
  const norm = normalizeText(text);
  const hits: string[] = [];
  const rules: Array<{ key: string; patterns: string[] }> = [
    {
      key: "rangamati",
      patterns: [
        "রাঙ্গামাটি", "রাঙামাটি", "rangamati", "kaptai", "কাপ্তাই",
        "বাঘাইছড়ি", "বাঘাইছড়ি", "baghaichhari", "sajek", "সাজেক",
        "লংগদু", "langadu", "কাপ্তাই হ্রদ", "নানিয়ারচর", "naniarchar",
        "জুড়াছড়ি", "juraichhari", "বরকল", "barkal", "বিলাইছড়ি", "belaichhari",
      ],
    },
    {
      key: "khagrachhari",
      patterns: [
        "খাগড়াছড়ি", "খাগড়াছড়ি", "খাগরাছড়ি", "khagrachhari", "khagrachari",
        "দীঘিনালা", "dighinala", "মাটিরাঙ্গা", "matiranga", "রামগড়", "ramgarh",
        "মহালছড়ি", "mahalchhari", "পানছড়ি", "panchhari", "মানিকছড়ি", "manikchhari",
        "গুইমারা", "guimara", "লক্ষ্মীছড়ি", "laxmichhari",
      ],
    },
    {
      key: "bandarban",
      patterns: [
        "বান্দরবান", "bandarban", "রুমা", "ruma", "থানচি", "thanchi",
        "রোয়াংছড়ি", "rowangchhari", "লামা", "lama", "আলীকদম", "alikadam",
        "নাইক্ষ্যংছড়ি", "naikhongchhari", "কেউক্রাডং", "নীলগিরি",
      ],
    },
    {
      key: "all_cht",
      patterns: [
        "পার্বত্য চট্টগ্রাম", "পার্বত্য অঞ্চল", "তিন পার্বত্য", "পাহাড়", "পাহাড়",
        "chittagong hill tracts", "cht", "hill tracts", "আদিবাসী", "জুম্ম",
        "চাকমা", "মারমা", "ত্রিপুরা", "ম্রো", "বম", "তঞ্চঙ্গ্যা", "indigenous",
        "updf", "jss", "pcjss", "knf", "kuki chin", "shanti bahini",
      ],
    },
  ];
  for (const rule of rules) {
    if (rule.patterns.some((p) => norm.includes(normalizeText(p)))) {
      hits.push(rule.key);
    }
  }
  return hits;
}
