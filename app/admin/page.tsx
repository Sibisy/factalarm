import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/admin-app";

export const metadata: Metadata = { title: "관리자 · 팩트알림", robots: { index: false } };

export default function AdminPage() {
  return <AdminApp />;
}
