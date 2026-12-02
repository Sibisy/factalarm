// 랭킹 순위 매기기 (순수 함수)
// 많이 올린 순서. 수가 같으면 같은 등수이고, 다음 등수는 그만큼 건너뛴다 (1, 2, 2, 4).
// 0개인 사람은 랭킹에 넣지 않는다.

export function assignRanks<T extends { count: number }>(items: T[]): (T & { rank: number })[] {
  const sorted = items.filter((i) => i.count > 0).sort((a, b) => b.count - a.count);
  let rank = 0;
  let prev = -1;
  return sorted.map((item, index) => {
    if (item.count !== prev) {
      rank = index + 1;
      prev = item.count;
    }
    return { ...item, rank };
  });
}

// 이름이 없으면 보여줄 이름
export const ANONYMOUS_NAME = "익명의 팩트러";
