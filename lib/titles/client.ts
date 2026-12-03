"use client";

import { z } from "zod";
import { ensureProfile } from "../auth";
import type { TitleTier } from "./tiers";

// 칭호 (화면 쪽). 칭호 목록·조건은 서버에만 있고, 여기서는 API만 부른다.

export const NEW_TITLES = "factalarm:new-titles";
export const TITLES_CHANGED = "factalarm:titles-changed";
// 서버에서 지금 대표 칭호를 받아올 때마다 알린다 (detail: PublicTitle | null)
export const EQUIPPED_TITLE = "factalarm:equipped-title";

function announceEquipped(title: PublicTitle | null) {
  window.dispatchEvent(new CustomEvent<PublicTitle | null>(EQUIPPED_TITLE, { detail: title }));
}

const tierSchema = z.enum(["bronze", "silver", "gold", "platinum", "diamond", "special", "admin"]);
const publicTitleSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: tierSchema,
  condition: z.string(),
  hidden: z.literal(true).optional(),
});
export type PublicTitle = z.infer<typeof publicTitleSchema>;

const entrySchema = z.object({
  id: z.string(),
  tier: tierSchema,
  owned: z.boolean(),
  earnedAt: z.string().nullable(),
  name: z.string().nullable(),
  condition: z.string().nullable(),
  hidden: z.boolean(),
  hint: z.string().nullable(),
  progress: z.tuple([z.number(), z.number()]).nullable(),
});
export type CodexEntry = z.infer<typeof entrySchema>;
const codexSchema = z.object({
  entries: z.array(entrySchema),
  equipped: z.string().nullable(),
  total: z.number(),
  ownedCount: z.number(),
});
export type Codex = z.infer<typeof codexSchema>;
export type { TitleTier };

async function post(path: string, body?: unknown): Promise<unknown> {
  await ensureProfile();
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  return response.json();
}

async function get(path: string): Promise<unknown> {
  await ensureProfile();
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  return response.json();
}

// 칭호 조건 다시 계산 (여러 번 불려도 잠깐 모았다가 한 번만 보낸다)
let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;
let again = false;

export function requestTitleCheck(delay = 600): void {
  if (typeof window === "undefined") return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(runCheck, delay);
}

async function runCheck() {
  timer = null;
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    const data = z.object({ titles: z.array(publicTitleSchema) }).parse(await post("/api/titles/check"));
    if (data.titles.length) {
      window.dispatchEvent(new CustomEvent<PublicTitle[]>(NEW_TITLES, { detail: data.titles }));
      window.dispatchEvent(new Event(TITLES_CHANGED));
    }
  } catch (error) {
    console.error("칭호 확인 실패", error);
  } finally {
    running = false;
    if (again) {
      again = false;
      requestTitleCheck();
    }
  }
}

// 관리자가 준 칭호처럼 아직 안 본 칭호만 가볍게 확인한다 (앱이 켜져 있는 동안 주기적으로)
let pollingUnseen = false;
export async function checkUnseenTitles(): Promise<void> {
  if (pollingUnseen || running) return;
  pollingUnseen = true;
  try {
    const data = z
      .object({ titles: z.array(publicTitleSchema), equipped: publicTitleSchema.nullable() })
      .parse(await post("/api/titles/unseen"));
    announceEquipped(data.equipped);
    if (data.titles.length) {
      window.dispatchEvent(new CustomEvent<PublicTitle[]>(NEW_TITLES, { detail: data.titles }));
      window.dispatchEvent(new Event(TITLES_CHANGED));
    }
  } catch (error) {
    console.error("새 칭호 확인 실패", error);
  } finally {
    pollingUnseen = false;
  }
}

export type Activity =
  | "share_claim"
  | "copy_link"
  | "share_invite"
  | "logo_tap"
  | "not_found"
  | "unfollow"
  | "hint_tap"
  | "claim_view"
  | "midnight";

// 활동을 남기고 칭호를 다시 확인한다. 실패해도 화면은 그대로 둔다.
export function logActivity(kind: Activity, ref = ""): void {
  post("/api/activity", { kind, ref })
    .then(() => requestTitleCheck())
    .catch((error) => console.error("활동 기록 실패", error));
}

export async function getCodex(): Promise<Codex> {
  return codexSchema.parse(await get("/api/titles"));
}

export async function getEquippedTitle(): Promise<PublicTitle | null> {
  return (await getHeaderTitles()).title;
}

// 대표 칭호와 관리자 칭호 (머리글용)
export async function getHeaderTitles(): Promise<{ title: PublicTitle | null; adminTitle: PublicTitle | null }> {
  const data = z
    .object({ title: publicTitleSchema.nullable(), adminTitle: publicTitleSchema.nullable().default(null) })
    .parse(await get("/api/titles/equip"));
  announceEquipped(data.title);
  return data;
}

export async function equipTitle(titleId: string | null): Promise<PublicTitle | null> {
  const data = z.object({ title: publicTitleSchema.nullable() }).parse(await post("/api/titles/equip", { titleId }));
  announceEquipped(data.title);
  window.dispatchEvent(new Event(TITLES_CHANGED));
  requestTitleCheck();
  return data.title;
}

export async function getProfilePublic(): Promise<boolean> {
  return z.object({ public: z.boolean() }).parse(await get("/api/profile/public")).public;
}

export async function setProfilePublic(value: boolean): Promise<boolean> {
  const result = z.object({ public: z.boolean() }).parse(await post("/api/profile/public", { public: value }));
  requestTitleCheck();
  return result.public;
}
