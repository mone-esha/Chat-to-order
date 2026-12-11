import type { Product } from "@chat-to-order/shared";

// Normalize text for fair comparison (from the document's I6 note)
// Bangla digits -> ASCII, lowercase, trim, collapse whitespace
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
  confidence: number; // 0.0 - 1.0
  alternatives: Product[]; // for "did you mean?" questions
}

// Simple Levenshtein distance for fuzzy matching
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

export function matchProduct(
  rawName: string,
  catalog: Product[]
): MatchResult {
  const needle = normalize(rawName);

  // 1. Exact alias/name match = confidence 1.0
  for (const p of catalog) {
    const candidates = [p.name, ...p.aliases].map(normalize);
    if (candidates.includes(needle)) {
      return { product: p, variantId: null, confidence: 1.0, alternatives: [] };
    }
  }

  // 2. Fuzzy match — score by best similarity
  const scored = catalog
    .map((p) => {
      const best = Math.min(
        ...[p.name, ...p.aliases].map(
          (c) =>
            levenshtein(needle, normalize(c)) /
            Math.max(needle.length, normalize(c).length)
        )
      );
      return { product: p, score: 1 - best }; // higher = better
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];

  if (!best) {
    return { product: null, variantId: null, confidence: 0, alternatives: [] };
  }

  // 3. Apply thresholds from the doc
  if (best.score >= 0.85) {
    return {
      product: best.product,
      variantId: null,
      confidence: best.score,
      alternatives: [],
    };
  }
  if (best.score >= 0.5) {
    // "Did you mean X?" — return top 3 alternatives above floor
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
  // Below 0.5 → no match, use full catalog as "which product?" options
  return {
    product: null,
    variantId: null,
    confidence: best.score,
    alternatives: catalog,
  };
}

// Match a size string to a variant of the product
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