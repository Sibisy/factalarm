"use client";

import { useMemo, useState } from "react";
import type { AdminMember } from "@/lib/admin-server";
import type { AdminTitle, GrantResult, MemberTitleRow, TitleHolderRow } from "@/lib/titles/admin";
import { TIER_LABEL, type TitleTier } from "@/lib/titles/tiers";
import { TitleEmblem } from "../titles/title-badge";
import { Loading, useAdminData } from "./use-admin-data";

// 관리자 칭호를 맨 위에 둔다 (임명은 회원 화면, 여기서는 칭호만 따로 고친다)
const TIER_ORDER: TitleTier[] = ["admin", "bronze", "silver", "gold", "platinum", "diamond", "special"];

type Mode = "byTitle" | "byMember";

// 칭호 관리 (최고 관리자만): 칭호별로 사람을 골라 주거나 빼앗고, 사람별로 칭호를 골라 주거나 빼앗는다.
// 초기화는 빼기만 하고 빼앗은 기록도 지워서, 조건을 채우면 다시 받게 한다 (시험용).
export function AdminTitles({ isSuper }: { isSuper: boolean }) {
  const [mode, setMode] = useState<Mode>("byTitle");

  if (!isSuper) {
    return (
      <p className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-[14px] text-slate-600">
        칭호 관리는 최고 관리자만 할 수 있어요.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
        {(
          [
            ["byTitle", "칭호별"],
            ["byMember", "사람별"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            className={`rounded-lg px-4 py-1.5 text-[14px] font-semibold ${
              mode === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "byTitle" ? <ByTitle /> : <ByMember />}
    </div>
  );
}

// ───────── 공통 ─────────

async function postJson(path: string, body: unknown): Promise<GrantResult | null> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  return (await response.json()) as GrantResult;
}

type TitleAction = "grant" | "revoke" | "reset";

function resultMessage(action: TitleAction, result: GrantResult | null): string {
  if (!result) return "처리하지 못했어요. 새로고침하고 다시 해 주세요.";
  const verb = action === "grant" ? "줬어요" : action === "reset" ? "초기화했어요" : "빼앗았어요";
  const skipped = result.skipped.length ? ` · ${result.skipped.length}건 건너뜀: ${[...new Set(result.skipped.map((s) => s.reason))].join(", ")}` : "";
  return `${result.done}건 ${verb}${skipped}`;
}

function Checkbox({ checked, indeterminate, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = !!indeterminate && !checked;
      }}
      onChange={onChange}
      className="h-4 w-4 cursor-pointer accent-blue-600"
    />
  );
}

function ActionBar({
  count,
  working,
  onGrant,
  onRevoke,
  onReset,
  grantLabel,
  revokeLabel,
}: {
  count: number;
  working: boolean;
  onGrant: () => void;
  onRevoke: () => void;
  onReset: () => void;
  grantLabel: string;
  revokeLabel: string;
}) {
  const [confirming, setConfirming] = useState<"revoke" | "reset" | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[13px] font-semibold text-slate-600">{count}개 선택</span>
      <button
        type="button"
        disabled={!count || working}
        onClick={onGrant}
        className="h-9 rounded-lg bg-blue-600 px-3.5 text-[13px] font-semibold text-white disabled:opacity-40"
      >
        {grantLabel}
      </button>
      {confirming ? (
        <span className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!count || working}
            onClick={() => {
              setConfirming(null);
              if (confirming === "reset") onReset();
              else onRevoke();
            }}
            className={`h-9 rounded-lg px-3.5 text-[13px] font-semibold text-white disabled:opacity-40 ${confirming === "reset" ? "bg-slate-700" : "bg-red-600"}`}
          >
            {confirming === "reset" ? "정말 초기화" : "정말 빼앗기"}
          </button>
          <button type="button" onClick={() => setConfirming(null)} className="h-9 px-2 text-[13px] text-slate-500">
            취소
          </button>
        </span>
      ) : (
        <>
          <button
            type="button"
            disabled={!count || working}
            onClick={() => setConfirming("revoke")}
            className="h-9 rounded-lg border border-red-200 bg-white px-3.5 text-[13px] font-semibold text-red-600 disabled:opacity-40"
          >
            {revokeLabel}
          </button>
          <button
            type="button"
            disabled={!count || working}
            onClick={() => setConfirming("reset")}
            title="칭호를 빼고 빼앗은 기록도 지워요. 로고 누르기처럼 한 번 하면 되는 조건은 기록도 지워서 다시 해야 받아요"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-600 disabled:opacity-40"
          >
            초기화
          </button>
        </>
      )}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[14px] outline-none focus:border-blue-400"
    />
  );
}

function formatDay(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000);
  return `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}.${d.getUTCDate()}`;
}

// ───────── 칭호별 ─────────

function ByTitle() {
  const titles = useAdminData<AdminTitle[]>("/api/admin/titles");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  if (titles.state.status !== "ready") return <Loading state={titles.state} />;
  const list = titles.state.data;
  const current = list.find((t) => t.id === selected) ?? null;
  const q = query.trim();

  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      <aside className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 md:max-h-[75vh] md:overflow-y-auto">
        <SearchBox value={query} onChange={setQuery} placeholder="칭호 이름 찾기" />
        {TIER_ORDER.map((tier) => {
          const rows = list.filter((t) => t.tier === tier && (!q || t.name.includes(q)));
          if (!rows.length) return null;
          return (
            <div key={tier}>
              <p className="px-1 pb-1 text-[12px] font-semibold text-slate-400">{TIER_LABEL[tier]}</p>
              <ul className="space-y-0.5">
                {rows.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(t.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${
                        selected === t.id ? "bg-blue-50 text-blue-800" : "hover:bg-slate-50"
                      }`}
                    >
                      <TitleEmblem tier={t.tier} name={t.name} size={20} />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{t.name}</span>
                      {t.hidden && <span className="text-[10px] text-slate-400">숨김</span>}
                      {t.manual && <span className="text-[10px] text-violet-500">직접</span>}
                      <span className="text-[12px] text-slate-400 tabular-nums">{t.holders}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </aside>
      <section className="min-w-0">
        {current ? (
          <TitleHolders key={current.id} title={current} onChanged={titles.reload} />
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-[14px] text-slate-500">
            왼쪽에서 칭호를 고르면 사람들이 여기 나와요
          </p>
        )}
      </section>
    </div>
  );
}

type HolderFilter = "all" | "has" | "not";

function TitleHolders({ title, onChanged }: { title: AdminTitle; onChanged: () => void }) {
  const holders = useAdminData<TitleHolderRow[]>(`/api/admin/titles/${title.id}`);
  const [filter, setFilter] = useState<HolderFilter>("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const rows = useMemo(() => {
    if (holders.state.status !== "ready") return [];
    const q = query.trim().toLowerCase();
    return holders.state.data.filter(
      (r) =>
        (filter === "all" || (filter === "has" ? r.has : !r.has)) &&
        (!q || r.username.includes(q) || (r.nickname ?? "").toLowerCase().includes(q) || (r.schoolCode ?? "").toLowerCase().includes(q)),
    );
  }, [holders.state, filter, query]);

  if (holders.state.status !== "ready") return <Loading state={holders.state} />;
  const all = holders.state.data;
  const visibleIds = rows.map((r) => r.profileId);
  const allPicked = visibleIds.length > 0 && visibleIds.every((id) => picked.has(id));
  const somePicked = visibleIds.some((id) => picked.has(id));

  function toggle(id: string) {
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setPicked((cur) => {
      const next = new Set(cur);
      if (allPicked) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }

  async function run(action: TitleAction) {
    setWorking(true);
    setMessage(null);
    const result = await postJson(`/api/admin/titles/${title.id}`, { action, profileIds: [...picked] });
    setMessage(resultMessage(action, result));
    setPicked(new Set());
    setWorking(false);
    holders.reload();
    onChanged();
  }

  const hasCount = all.filter((r) => r.has).length;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <TitleEmblem tier={title.tier} name={title.name} size={44} />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-slate-400">
            {TIER_LABEL[title.tier]}
            {title.hidden && " · 숨은 칭호"}
            {title.manual && " · 관리자가 주는 칭호"}
            {title.league && " · 학교 대항전"}
          </p>
          <h2 className="text-[20px] font-bold">{title.name}</h2>
          <p className="text-[13px] text-slate-500">{title.condition}</p>
          {title.id === "first-step" && <p className="mt-1 text-[12px] font-semibold text-violet-600">지금 {hasCount} / 10명</p>}
          {title.id === "reserve-admin" && (
            <p className="mt-1 text-[12px] text-violet-600">이의 제기가 20번 이상 받아들여진 사람에게만 줄 수 있어요</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-0.5 text-[13px]">
          {(
            [
              ["all", `모두 ${all.length}`],
              ["has", `가진 사람 ${hasCount}`],
              ["not", `없는 사람 ${all.length - hasCount}`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-md px-2.5 py-1 font-semibold ${filter === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="아이디·닉네임·학교 코드 찾기" />
      </div>

      <ActionBar
        count={picked.size}
        working={working}
        onGrant={() => run("grant")}
        onRevoke={() => run("revoke")}
        onReset={() => run("reset")}
        grantLabel="이 칭호 주기"
        revokeLabel="이 칭호 빼앗기"
      />
      {message && <p className="rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-700">{message}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="w-full min-w-[34rem] text-[14px]">
          <thead className="bg-slate-50 text-left text-[12px] text-slate-500">
            <tr>
              <th className="w-10 px-3 py-2">
                <Checkbox checked={allPicked} indeterminate={somePicked} onChange={toggleAll} label="보이는 사람 모두 선택" />
              </th>
              <th className="px-2 py-2 font-semibold">아이디</th>
              <th className="px-2 py-2 font-semibold">닉네임</th>
              <th className="px-2 py-2 font-semibold">학교</th>
              <th className="px-2 py-2 font-semibold">상태</th>
              {title.id === "reserve-admin" && <th className="px-2 py-2 font-semibold">받아들여진 이의 제기</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.profileId}
                onClick={() => toggle(r.profileId)}
                className={`cursor-pointer border-t border-slate-100 ${picked.has(r.profileId) ? "bg-blue-50/60" : "hover:bg-slate-50"}`}
              >
                <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={picked.has(r.profileId)} onChange={() => toggle(r.profileId)} label={`${r.username} 선택`} />
                </td>
                <td className="px-2 py-2 font-semibold">{r.username}</td>
                <td className="px-2 py-2 text-slate-600">{r.nickname ?? "-"}</td>
                <td className="px-2 py-2 font-mono text-[13px] text-slate-500">{r.schoolCode ?? "-"}</td>
                <td className="px-2 py-2">
                  {r.has ? (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[12px] font-semibold text-emerald-700">
                      가짐{r.granted ? " · 직접 줌" : ""} {formatDay(r.earnedAt)}
                    </span>
                  ) : r.revoked ? (
                    <span className="rounded-md bg-red-50 px-2 py-0.5 text-[12px] font-semibold text-red-600">빼앗김</span>
                  ) : (
                    <span className="text-[12px] text-slate-400">없음</span>
                  )}
                </td>
                {title.id === "reserve-admin" && (
                  <td className={`px-2 py-2 tabular-nums ${r.acceptedDisputes >= 20 ? "font-bold text-violet-600" : "text-slate-500"}`}>
                    {r.acceptedDisputes}
                  </td>
                )}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-[13px] text-slate-400">
                  맞는 사람이 없어요
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────── 사람별 ─────────

function ByMember() {
  const members = useAdminData<AdminMember[]>("/api/admin/members");
  const [selected, setSelected] = useState<AdminMember | null>(null);
  const [query, setQuery] = useState("");

  if (members.state.status !== "ready") return <Loading state={members.state} />;
  const q = query.trim().toLowerCase();
  const list = members.state.data.filter(
    (m) => !q || m.username.includes(q) || (m.nickname ?? "").toLowerCase().includes(q) || (m.schoolCode ?? "").toLowerCase().includes(q),
  );

  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      <aside className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 md:max-h-[75vh] md:overflow-y-auto">
        <SearchBox value={query} onChange={setQuery} placeholder="아이디·닉네임·학교 코드 찾기" />
        <ul className="space-y-0.5">
          {list.map((m) => (
            <li key={m.profileId}>
              <button
                type="button"
                onClick={() => setSelected(m)}
                className={`w-full rounded-lg px-2 py-1.5 text-left ${
                  selected?.profileId === m.profileId ? "bg-blue-50 text-blue-800" : "hover:bg-slate-50"
                }`}
              >
                <span className="block truncate text-[14px] font-semibold">{m.username}</span>
                <span className="block truncate text-[12px] text-slate-400">
                  {m.nickname ?? "닉네임 없음"}
                  {m.schoolCode ? ` · ${m.schoolCode}` : ""}
                </span>
              </button>
            </li>
          ))}
          {!list.length && <li className="px-2 py-4 text-center text-[13px] text-slate-400">맞는 사람이 없어요</li>}
        </ul>
      </aside>
      <section className="min-w-0">
        {selected ? (
          <MemberTitles key={selected.profileId} member={selected} />
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-[14px] text-slate-500">
            왼쪽에서 사람을 고르면 칭호가 여기 나와요
          </p>
        )}
      </section>
    </div>
  );
}

function MemberTitles({ member }: { member: AdminMember }) {
  const titles = useAdminData<MemberTitleRow[]>(`/api/admin/members/${member.profileId}/titles`);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [onlyOwned, setOnlyOwned] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (titles.state.status !== "ready") return <Loading state={titles.state} />;
  const all = titles.state.data;
  const rows = onlyOwned ? all.filter((t) => t.has) : all;
  const visibleIds = rows.map((t) => t.id);
  const allPicked = visibleIds.length > 0 && visibleIds.every((id) => picked.has(id));
  const somePicked = visibleIds.some((id) => picked.has(id));

  function toggle(id: string) {
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setPicked((cur) => {
      const next = new Set(cur);
      if (allPicked) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }
  async function run(action: TitleAction) {
    setWorking(true);
    setMessage(null);
    const result = await postJson(`/api/admin/members/${member.profileId}/titles`, { action, titleIds: [...picked] });
    setMessage(resultMessage(action, result));
    setPicked(new Set());
    setWorking(false);
    titles.reload();
  }

  const ownedCount = all.filter((t) => t.has).length;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div>
        <h2 className="text-[20px] font-bold">{member.username}</h2>
        <p className="text-[13px] text-slate-500">
          {member.nickname ?? "닉네임 없음"}
          {member.schoolCode ? ` · 학교 ${member.schoolCode}` : ""} · 칭호 {ownedCount}개
        </p>
      </div>

      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[13px]">
        {(
          [
            [true, `가진 칭호 ${ownedCount}`],
            [false, `모든 칭호 ${all.length}`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={label}
            type="button"
            onClick={() => setOnlyOwned(value)}
            className={`rounded-md px-2.5 py-1 font-semibold ${onlyOwned === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <ActionBar
        count={picked.size}
        working={working}
        onGrant={() => run("grant")}
        onRevoke={() => run("revoke")}
        onReset={() => run("reset")}
        grantLabel="선택한 칭호 주기"
        revokeLabel="선택한 칭호 빼앗기"
      />
      {message && <p className="rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-700">{message}</p>}

      <div className="rounded-xl border border-slate-100">
        <label className="flex cursor-pointer items-center gap-3 border-b border-slate-100 bg-slate-50 px-3 py-2 text-[12px] font-semibold text-slate-500">
          <Checkbox checked={allPicked} indeterminate={somePicked} onChange={toggleAll} label="모두 선택" />
          모두 선택
        </label>
        <ul>
          {rows.map((t) => (
            <li key={t.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 border-t border-slate-100 px-3 py-2 first:border-t-0 ${
                  picked.has(t.id) ? "bg-blue-50/60" : "hover:bg-slate-50"
                }`}
              >
                <Checkbox checked={picked.has(t.id)} onChange={() => toggle(t.id)} label={`${t.name} 선택`} />
                <span className={t.has ? "" : "opacity-40 grayscale"}>
                  <TitleEmblem tier={t.tier} name={t.name} size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{t.name}</span>
                  <span className="text-[12px] text-slate-400">{TIER_LABEL[t.tier]}</span>
                </span>
                {t.has ? (
                  <span className="text-[12px] text-emerald-700">가짐 {formatDay(t.earnedAt)}</span>
                ) : t.revoked ? (
                  <span className="text-[12px] text-red-600">빼앗김</span>
                ) : (
                  <span className="text-[12px] text-slate-400">없음</span>
                )}
              </label>
            </li>
          ))}
          {!rows.length && <li className="px-3 py-6 text-center text-[13px] text-slate-400">가진 칭호가 없어요</li>}
        </ul>
      </div>
    </div>
  );
}
