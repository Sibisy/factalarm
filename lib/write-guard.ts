import { z } from "zod";
import { createClient } from "./supabase/client";

// 관리자 차단·긴급 멈춤·하루 제한 (마이그레이션 0019). 실제로 막는 것은 DB 규칙이고,
// 여기서는 올리기 전에 이유를 물어서 학생에게 알맞은 문장을 보여준다.

export const WRITE_KINDS = ["claims", "disputes", "evidence", "schools"] as const;
export type WriteKind = (typeof WRITE_KINDS)[number];

export const BLOCK_REASONS = ["blocked", "paused", "too_many"] as const;
export type BlockReason = (typeof BLOCK_REASONS)[number];

export const BLOCK_MESSAGES: Record<BlockReason, string> = {
  blocked: "관리자가 이 사용자를 막아 두었어요. 지금은 올릴 수 없어요.",
  paused: "관리자가 잠시 멈춰 뒀어요. 조금 있다가 다시 해 주세요.",
  too_many: "오늘은 더 올릴 수 없어요. 내일 다시 해 주세요.",
};

export class WriteBlockedError extends Error {
  constructor(readonly reason: BlockReason) {
    super(reason);
  }
}

// 오류 메시지 안에 이유가 들어 있으면 꺼낸다 (DB가 raise한 이유)
export function blockReasonOf(error: unknown): BlockReason | null {
  if (error instanceof WriteBlockedError) return error.reason;
  const text = error instanceof Error ? error.message : typeof error === "object" && error ? String((error as { message?: unknown }).message ?? "") : "";
  return BLOCK_REASONS.find((reason) => text.includes(reason)) ?? null;
}

// 올리기 전에 막혔는지 확인한다. 막혔으면 WriteBlockedError를 던진다.
export async function assertCanWrite(kind: WriteKind): Promise<void> {
  const { data, error } = await createClient().rpc("write_block_reason", { p_kind: kind });
  if (error) throw error;
  const reason = z.enum(BLOCK_REASONS).nullable().catch(null).parse(data);
  if (reason) throw new WriteBlockedError(reason);
}
