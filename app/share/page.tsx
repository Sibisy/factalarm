import { ShareSheet } from "@/components/share-sheet";
import { findUrl } from "@/lib/url";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SharePage({ searchParams }: { searchParams: SearchParams }) {
  const { url, text, title } = await searchParams;

  // 인스타는 링크를 넣는 칸이 일정하지 않아서 세 값 모두에서 찾는다.
  const sharedUrl = findUrl([url, text, title].flat().filter(Boolean).join(" "));

  return <ShareSheet sharedUrl={sharedUrl} />;
}
