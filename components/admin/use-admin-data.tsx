"use client";

import { useCallback, useEffect, useState } from "react";

type State<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

// 한 번 불러온 데이터를 기억한다. 다른 메뉴에 갔다 와도 바로 보여주고, 뒤에서 새로 받아온다.
// 관리자 로그아웃이나 새로고침(창 다시 열기)을 하면 사라진다.
const cache = new Map<string, unknown>();

export function clearAdminCache() {
  cache.clear();
}

// 관리자 API에서 데이터를 불러온다. reload로 다시 불러올 수 있다.
export function useAdminData<T>(path: string) {
  const [loaded, setLoaded] = useState<{ path: string; state: State<T> } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(path, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as T;
        cache.set(path, data);
        if (active) setLoaded({ path, state: { status: "ready", data } });
      })
      .catch((error) => {
        console.error("관리자 데이터 불러오기 실패", path, error);
        // 기억해 둔 데이터가 있으면 그대로 보여주고, 없을 때만 오류를 보여준다.
        if (active && !cache.has(path)) setLoaded({ path, state: { status: "error" } });
      });
    return () => {
      active = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  let state: State<T>;
  if (loaded?.path === path) state = loaded.state;
  else if (cache.has(path)) state = { status: "ready", data: cache.get(path) as T };
  else state = { status: "loading" };
  return { state, reload };
}

export async function adminPost(path: string, body?: unknown): Promise<boolean> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  return response.ok;
}

export function Loading({ state }: { state: { status: "loading" } | { status: "error" } }) {
  if (state.status === "error") {
    return (
      <p className="rounded-xl border border-red-100 bg-white px-4 py-3 text-[14px] text-red-600">
        불러오지 못했어요. 위의 새로고침을 눌러 주세요.
      </p>
    );
  }
  // 불러오는 동안 빈 화면 대신 자리만 먼저 보여준다.
  return (
    <div className="space-y-3" aria-label="불러오는 중">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
  );
}
