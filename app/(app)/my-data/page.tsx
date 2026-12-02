import type { Metadata } from "next";
import { MyDataView } from "@/components/my-data-view";

export const metadata: Metadata = { title: "내 정보 · 팩트알림" };

export default function MyDataPage() {
  return <MyDataView />;
}
