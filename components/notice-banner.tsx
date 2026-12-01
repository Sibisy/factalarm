"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { ensureProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

// 관리자가 쓴 공지를 홈 맨 위에 보여준다. 공지가 없으면 아무것도 안 보인다.
export function NoticeBanner() {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    ensureProfile()
      .then(() => createClient().from("app_settings").select("value").eq("key", "notice").maybeSingle())
      .then(({ data }) => {
        const parsed = z.string().safeParse(data?.value);
        setNotice(parsed.success && parsed.data.trim() ? parsed.data.trim() : null);
      })
      .catch(() => setNotice(null));
  }, []);

  if (!notice) return null;
  return (
    <aside className="flex gap-2.5 rounded-2xl bg-blue-50 px-4 py-3 text-[14px] leading-relaxed break-keep text-blue-900">
      <span aria-hidden className="mt-0.5 shrink-0 rounded-md bg-blue-600 px-1.5 text-[11px] leading-5 font-bold text-white">
        공지
      </span>
      <p className="whitespace-pre-line">{notice}</p>
    </aside>
  );
}
