"use client";

import { useEffect, useRef, useState } from "react";
import {
  equipTitle,
  getCodex,
  TITLES_CHANGED,
  type Codex,
  type CodexEntry,
  type TitleTier,
} from "@/lib/titles/client";
import { TIER_LABEL } from "@/lib/titles/tiers";
import { TitleBadge, TitleEmblem } from "./title-badge";
import { SecretLine } from "./secret-line";

const SECTIONS: { tier: TitleTier; note?: string }[] = [
  { tier: "bronze" },
  { tier: "silver" },
  { tier: "gold" },
  { tier: "platinum" },
  { tier: "diamond", note: "다이아 칭호는 따기 전까지 이름도 조건도 비밀이에요." },
  { tier: "special" },
];

type State = { status: "loading" } | { status: "error" } | { status: "ready"; codex: Codex };

// 칭호 도감: 모든 칭호를 등급별로 보여준다. 딴 칭호는 대표로 달 수 있다.
export function TitleCodex() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [open, setOpen] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      getCodex()
        .then((codex) => alive && setState({ status: "ready", codex }))
        .catch((error) => {
          console.error("칭호 도감 불러오기 실패", error);
          if (alive) setState({ status: "error" });
        });
    load();
    window.addEventListener(TITLES_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(TITLES_CHANGED, load);
    };
  }, []);

  // 알림을 눌러서 들어오면 그 칭호로 내려가서 잠깐 빛나게 한다
  const ready = state.status === "ready";
  useEffect(() => {
    if (!ready) return;
    const id = decodeURIComponent(location.hash.replace(/^#title-/, ""));
    if (!id || id === location.hash) return;
    const el = document.getElementById(`title-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const show = setTimeout(() => {
      setOpen(id);
      setFlash(id);
    }, 0);
    const hide = setTimeout(() => setFlash(null), 2200);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [ready]);

  if (state.status === "loading") {
    return (
      <div className="space-y-3">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }
  if (state.status === "error") {
    return <p className="rounded-2xl bg-slate-50 p-4 text-slate-600">도감을 불러오지 못했어요. 조금 있다가 다시 열어 주세요.</p>;
  }

  const { codex } = state;
  const equipped = codex.entries.find((e) => e.id === codex.equipped && e.owned && e.name);

  async function equip(id: string | null) {
    setWorking(true);
    try {
      await equipTitle(id);
      const next = await getCodex();
      setState({ status: "ready", codex: next });
    } catch (error) {
      console.error("대표 칭호 바꾸기 실패", error);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-slate-900 p-4 text-white">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="type-h1">칭호 도감</h1>
            <p className="mt-0.5 text-[13px] text-slate-400">모은 칭호를 대표로 달 수 있어요</p>
          </div>
          <p className="text-[15px] font-bold">
            {codex.ownedCount}
            <span className="text-slate-500"> / {codex.total}</span>
          </p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-400 to-violet-400"
            style={{ width: `${(codex.ownedCount / codex.total) * 100}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
          <span className="text-[13px] text-slate-300">대표 칭호</span>
          {equipped && equipped.name ? (
            <span className="flex min-w-0 items-center gap-2">
              <TitleBadge title={{ name: equipped.name, tier: equipped.tier }} />
              <button
                type="button"
                disabled={working}
                onClick={() => equip(null)}
                className="shrink-0 text-[12px] text-slate-400 underline underline-offset-2 disabled:opacity-50"
              >
                떼기
              </button>
            </span>
          ) : (
            <span className="text-[13px] text-slate-500">아직 없어요</span>
          )}
        </div>
      </section>

      {SECTIONS.map(({ tier, note }) => {
        const entries = codex.entries.filter((e) => e.tier === tier);
        const have = entries.filter((e) => e.owned).length;
        return (
          <section key={tier}>
            <div className="mb-2 flex items-center gap-2">
              <TitleEmblem tier={tier} size={22} />
              <h2 className="type-h2 text-slate-900">{TIER_LABEL[tier]}</h2>
              <span className="text-[13px] text-slate-400">
                {have} / {entries.length}
              </span>
            </div>
            {note && <p className="mb-2 text-[12px] text-slate-400">{note}</p>}
            {/* 넓은 화면에서는 2칸 격자. 같은 줄 칸은 높이를 맞춘다 (진행 막대가 있는 칸 기준) */}
            <ul className="grid gap-1.5 @5xl:grid-cols-2">
              {entries.map((entry) => (
                <CodexRow
                  key={entry.id}
                  entry={entry}
                  open={open === entry.id}
                  flash={flash === entry.id}
                  equipped={codex.equipped === entry.id}
                  working={working}
                  onToggle={() => setOpen((cur) => (cur === entry.id ? null : entry.id))}
                  onEquip={() => equip(entry.id)}
                />
              ))}
            </ul>
          </section>
        );
      })}

      <SecretLine id="codex-master" text="모든 이야기를 손에 넣었다" />
    </div>
  );
}

function CodexRow({
  entry,
  open,
  flash,
  equipped,
  working,
  onToggle,
  onEquip,
}: {
  entry: CodexEntry;
  open: boolean;
  flash: boolean;
  equipped: boolean;
  working: boolean;
  onToggle: () => void;
  onEquip: () => void;
}) {
  const [hint, setHint] = useState(false);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 숨은 칭호는 꾹 누르면 힌트가 잠깐 흐리게 뜬다
  function startPress() {
    if (!entry.hint) return;
    press.current = setTimeout(() => {
      setHint(true);
      setTimeout(() => setHint(false), 2200);
    }, 450);
  }
  function endPress() {
    if (press.current) clearTimeout(press.current);
  }

  const name = entry.name ?? "???";
  const condition = entry.condition ?? "???";

  return (
    <li
      id={`title-${entry.id}`}
      className={`flex scroll-mt-24 flex-col rounded-xl border transition-shadow ${
        flash ? "border-blue-300 shadow-[0_0_0_4px_rgba(49,130,246,0.18)]" : "border-slate-100"
      } ${entry.owned ? "bg-white" : "bg-slate-50"}`}
    >
      <button
        type="button"
        onClick={entry.owned ? onToggle : undefined}
        onPointerDown={startPress}
        onPointerUp={endPress}
        onPointerLeave={endPress}
        onContextMenu={(event) => entry.hint && event.preventDefault()}
        className="flex w-full flex-1 items-center gap-3 px-3 py-2.5 text-left select-none"
      >
        <span className={entry.owned ? "" : "opacity-40 grayscale"}>
          <TitleEmblem tier={entry.tier} name={entry.name ?? undefined} size={34} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className={`truncate text-[15px] font-bold ${entry.owned ? "text-slate-900" : "text-slate-400"}`}>
              {name}
            </span>
            {equipped && <span className="shrink-0 rounded bg-blue-50 px-1.5 text-[11px] font-semibold text-blue-600">대표</span>}
          </span>
          <span className="relative block">
            <span
              className={`block text-[12.5px] leading-5 transition-opacity ${hint ? "opacity-0" : "opacity-100"} ${
                entry.owned ? "text-slate-500" : "text-slate-400"
              }`}
            >
              {condition}
            </span>
            {entry.hint && (
              <span
                className={`pointer-events-none absolute inset-0 text-[12.5px] leading-5 text-slate-500 italic transition-opacity duration-500 ${
                  hint ? "opacity-70" : "opacity-0"
                }`}
              >
                {entry.hint}
              </span>
            )}
          </span>
          {entry.progress && (
            <span className="mt-1 flex items-center gap-2">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-200">
                <span
                  className="block h-full rounded-full bg-blue-500"
                  style={{ width: `${(entry.progress[0] / entry.progress[1]) * 100}%` }}
                />
              </span>
              <span className="shrink-0 text-[11px] text-slate-400">
                {entry.progress[0]} / {entry.progress[1]}
              </span>
            </span>
          )}
        </span>
        {entry.owned && entry.earnedAt && (
          <span className="shrink-0 text-[11px] text-slate-400">{formatShort(entry.earnedAt)}</span>
        )}
      </button>
      {open && entry.owned && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2">
          <span className="text-[12px] text-slate-500">
            {equipped ? "지금 대표 칭호예요" : "프로필과 이름 옆에 보여요"}
          </span>
          {!equipped && (
            <button
              type="button"
              disabled={working}
              onClick={onEquip}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              대표로 달기
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function formatShort(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000);
  return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`;
}
