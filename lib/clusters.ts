export type SourceArticle = { title: string; domain: string };

const SIMILARITY_THRESHOLD = 0.6;

export function normalizeTitle(title: string): string {
  return title.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
}

function bigrams(text: string): Set<string> {
  const result = new Set<string>();
  for (let i = 0; i < text.length - 1; i++) result.add(text.slice(i, i + 2));
  return result;
}

export function titleSimilarity(a: string, b: string): number {
  const left = bigrams(normalizeTitle(a));
  const right = bigrams(normalizeTitle(b));
  if (left.size === 0 || right.size === 0) return 0;

  const shared = [...left].filter((pair) => right.has(pair)).length;
  return shared / (left.size + right.size - shared);
}

// 제목이 비슷하거나 언론사가 같으면 한 묶음으로 친다. 받아쓰기 기사를 여러 곳으로 세지 않기 위해서다.
export function clusterArticles<T extends SourceArticle>(articles: T[]): T[][] {
  const parents = articles.map((_, index) => index);

  const find = (index: number): number => {
    while (parents[index] !== index) index = parents[index];
    return index;
  };

  for (let i = 0; i < articles.length; i++) {
    for (let j = i + 1; j < articles.length; j++) {
      const sameDomain = articles[i].domain === articles[j].domain;
      const sameStory =
        titleSimilarity(articles[i].title, articles[j].title) >= SIMILARITY_THRESHOLD;
      if (sameDomain || sameStory) parents[find(j)] = find(i);
    }
  }

  const clusters = new Map<number, T[]>();
  articles.forEach((article, index) => {
    const root = find(index);
    clusters.set(root, [...(clusters.get(root) ?? []), article]);
  });
  return [...clusters.values()];
}

export function countIndependentSources(articles: SourceArticle[]): number {
  return clusterArticles(articles).length;
}
