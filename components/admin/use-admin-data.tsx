"use client";

import { useCallback, useEffect, useState } from "react";

type State<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

// 관리자 API에서 데이터를 불러온다. reload로 다시 불러올 수 있다.
export function useAdminData<T>(path: string) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(path, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as T;
        if (active) setState({ status: "ready", data });
      })
      .catch((error) => {
        console.error("관리자 데이터 불러오기 실패", path, error);
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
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
  return (
    <p className="rounded-xl bg-slate-100 px-4 py-3 text-[14px] text-slate-600">
      {state.status === "loading" ? "불러오는 중" : "불러오지 못했어요. 새로고침해 주세요."}
    </p>
  );
}
