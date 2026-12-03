"use client";

import { getAccountLabel, isAdmin } from "./account";
import { getHeaderTitles, type TitleTier } from "./titles/client";

// 머리글에 보여줄 이름을 이 기기에 기억해 뒀다가 바로 보여주고, 뒤에서 새로 확인한다.
// 기억하는 건 이름(닉네임 또는 아이디), 관리자 여부, 대표 칭호뿐이다.

type ShortTitle = { name: string; tier: TitleTier };
// adminTitle: 관리자 칭호 (대표 칭호와 같이 보여준다)
export type HeaderLabel = { name: string; admin: boolean; title?: ShortTitle | null; adminTitle?: ShortTitle | null } | null;

const CACHE_KEY = "factalarm:header-label";
const listeners = new Set<() => void>();
let current: HeaderLabel | undefined = readCache();
let loading: Promise<void> | null = null;

function readCache(): HeaderLabel | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw === null) return undefined;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null) return null;
    if (
      typeof parsed === "object" &&
      typeof (parsed as { name?: unknown }).name === "string" &&
      typeof (parsed as { admin?: unknown }).admin === "boolean"
    ) {
      return parsed as HeaderLabel;
    }
  } catch {
    // 저장소를 못 쓰는 브라우저면 그냥 새로 불러온다.
  }
  return undefined;
}

function set(value: HeaderLabel) {
  current = value;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(value));
  } catch {
    // 저장이 안 돼도 화면에는 보인다.
  }
  listeners.forEach((listener) => listener());
}

// 대표 칭호만 바꾼다 (관리자가 빼앗거나 새로 달았을 때). 로그인 안 했으면 그대로 둔다.
export function setHeaderTitle(title: { name: string; tier: TitleTier } | null) {
  if (!current) return;
  const same = current.title?.name === title?.name && current.title?.tier === title?.tier;
  if (same || (!current.title && !title)) return;
  set({ ...current, title: title ? { name: title.name, tier: title.tier } : null });
}

export function subscribeHeaderLabel(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getHeaderLabel(): HeaderLabel | undefined {
  return current;
}

export function getServerHeaderLabel(): HeaderLabel | undefined {
  return undefined;
}

export function refreshHeaderLabel(): Promise<void> {
  loading ??= (async () => {
    const label = await getAccountLabel();
    if (!label) {
      set(null);
      return;
    }
    const [admin, titles] = await Promise.all([
      isAdmin().catch(() => false),
      getHeaderTitles().catch(() => ({ title: null, adminTitle: null })),
    ]);
    const short = (t: ShortTitle | null) => (t ? { name: t.name, tier: t.tier } : null);
    set({ name: label.name, admin, title: short(titles.title), adminTitle: short(titles.adminTitle) });
  })()
    .catch(() => undefined)
    .finally(() => {
      loading = null;
    });
  return loading;
}
