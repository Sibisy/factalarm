"use client";

import { useEffect, useState } from "react";

const ACTIONS = [
  { label: "+1일", hours: 24 },
  { label: "+7일", hours: 168 },
  { label: "지금 다시 확인", hours: 0 },
];

export function DemoPanel({ claimId, onChecked }: { claimId: string; onChecked: () => void }) {
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [allowed, setAllowed] = useState(false);

  // 쓸 수 있는 사람에게만 보여준다 (서버가 POST에서도 한 번 더 막는다)
  useEffect(() => {
    let active = true;
    fetch(`/api/claims/${claimId}/demo`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { allowed: false }))
      .then((data: { allowed?: boolean }) => {
        if (active) setAllowed(data.allowed === true);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [claimId]);

  async function run(hours: number) {
    setRunning(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/claims/${claimId}/demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hours }),
      });
      if (!response.ok) throw new Error(`시연 요청 실패: ${response.status}`);
      onChecked();
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      setRunning(false);
    }
  }

  if (!allowed) return null;

  return (
    <section className="rounded-2xl border-2 border-dashed border-purple-300 px-4 py-4">
      <h2 className="font-bold text-purple-800">시연 패널</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {ACTIONS.map(({ label, hours }) => (
          <button
            key={label}
            type="button"
            disabled={running}
            onClick={() => run(hours)}
            className="rounded-xl bg-purple-100 px-2 py-3 text-sm font-bold text-purple-800 disabled:opacity-50"
          >
            {label}
          </button>
        ))}
      </div>
      {running && <p className="mt-2 text-sm text-slate-600">확인하는 중</p>}
      {failed && <p className="mt-2 text-sm text-amber-800">실행하지 못했어요. 다시 눌러 주세요.</p>}
    </section>
  );
}
