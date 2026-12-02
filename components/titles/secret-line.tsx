"use client";

import { logActivity } from "@/lib/titles/client";

// 앱 곳곳에 숨긴 문장 (다이아 칭호 힌트). 아주 작고 흐리게 보이고, 누르면 기록한다 (숨은그림찾기).
export function SecretLine({ id, text }: { id: string; text: string }) {
  return (
    <button
      type="button"
      onClick={() => logActivity("hint_tap", id)}
      className="mx-auto mt-6 block text-[10px] tracking-[0.2em] text-slate-300/70 select-none"
    >
      {text}
    </button>
  );
}
