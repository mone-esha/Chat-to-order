import type { Product } from "@chat-to-order/shared";

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
    .replace(/\s+/g, " ");
}

export interface MatchResult {
  product: Product | null;
  variantId: string | null;
  confidence: number;
  alternatives: Product[];
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) dp[i]![0] = i;
  for (let j = 0; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i]![j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1]![j - 1]!
          : 1 + Math.min(dp[i - 1]![j]!, dp[i]![j - 1]!, dp[i - 1]![j - 1]!);
    }
  }
  return dp[a.length]![b.length]!;
}

export function matchProduct(rawName: string, catalog: Product[]): MatchResult {
  const needle = normalize(rawName);

  // 1. Exact alias/name match = confidence 1.0
  for (const p of catalog) {
    const candidates = [p.name, ...p.aliases].map(normalize);
    if (candidates.includes(needle)) {
      return { product: p, variantId: null, confidence: 1.0, alternatives: [] };
    }
  }

  // 2. Single-token match: if the needle is one word, find products whose
  // name or aliases contain that word as a token. "shirt" matches all
  // products with "shirt" in the name → clarification asks which one.
  const needleTokens = needle.split(" ").filter(Boolean);
  if (needleTokens.length === 1) {
    const token = needleTokens[0]!;
    const tokenMatches = catalog.filter((p) => {
      const candidates = [p.name, ...p.aliases].map(normalize);
      return candidates.some((c) => c.split(" ").includes(token));
    });
    if (tokenMatches.length === 1) {
      return {
        product: tokenMatches[0]!,
        variantId: null,
        confidence: 0.9,
        alternatives: [],
      };
    }
    if (tokenMatches.length > 1) {
      return {
        product: null,
        variantId: null,
        confidence: 0.6,
        alternatives: tokenMatches.slice(0, 6),
      };
    }
  }

  // 3. Fuzzy match — score by best similarity
  const scored = catalog
    .map((p) => {
      const best = Math.min(
        ...[p.name, ...p.aliases].map(
          (c) =>
            levenshtein(needle, normalize(c)) /
            Math.max(needle.length, normalize(c).length)
        )
      );
      return { product: p, score: 1 - best };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];

  if (!best) {
    return { product: null, variantId: null, confidence: 0, alternatives: [] };
  }

  if (best.score >= 0.85) {
    return {
      product: best.product,
      variantId: null,
      confidence: best.score,
      alternatives: [],
    };
  }
  if (best.score >= 0.5) {
    const alternatives = scored
      .filter((s) => s.score >= 0.4)
      .slice(0, 3)
      .map((s) => s.product);
    return {
      product: null,
      variantId: null,
      confidence: best.score,
      alternatives,
    };
  }
  return {
    product: null,
    variantId: null,
    confidence: best.score,
    alternatives: catalog,
  };
}

export function matchVariant(
  product: Product,
  size: string | null,
  color: string | null
): string | null {
  if (product.variants.length === 0) return null;
  if (!size && !color) return null;

  const normSize = size ? normalize(size) : null;
  const normColor = color ? normalize(color) : null;

  const found = product.variants.find((v) => {
    const sizeOk = !normSize || (v.size && normalize(v.size) === normSize);
    const colorOk = !normColor || (v.color && normalize(v.color) === normColor);
    return sizeOk && colorOk;
  });

  return found?.id ?? null;
}