"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  createSchool,
  findSchool,
  getMySchool,
  joinSchool,
  leaveSchool,
  normalizeSchoolCode,
  SCHOOL_CODE_LENGTH,
  shareInvite,
  suggestSchoolCode,
  type School,
  type ShareResult,
} from "@/lib/schools";
import { BLOCK_MESSAGES } from "@/lib/write-guard";
import { SkeletonCard } from "./skeleton";
import { SecretLine } from "./titles/secret-line";

const SHARE_MESSAGES: Record<ShareResult, string | null> = {
  shared: null,
  cancelled: null,
  copied: "초대 메시지를 복사했어요. 카톡에 붙여 넣어 보내 주세요.",
  failed: "공유가 안 됐어요. 코드를 직접 알려 주세요.",
};

const INPUT =
  "h-12 min-w-0 flex-1 rounded-xl bg-slate-100 px-4 text-[16px] outline-none focus:bg-white focus:ring-2 focus:ring-blue-500";
const BUTTON = "h-12 shrink-0 rounded-xl px-4 text-[15px] font-semibold disabled:opacity-40";

// 우리 학교: 코드로 들어가기, 학교 만들기, 친구 초대
export function SchoolSection({ onChanged }: { onChanged?: (school: School | null) => void }) {
  const [school, setSchool] = useState<School | null | undefined>(undefined);
  const [choosing, setChoosing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // 방금 학교를 만들었으면 숨긴 문장이 달라진다 (다이아 칭호 힌트)
  const [founded, setFounded] = useState(false);

  useEffect(() => {
    getMySchool()
      .then(setSchool)
      .catch(() => setSchool(null));
  }, []);

  function changed(next: School | null) {
    setSchool(next);
    setChoosing(false);
    onChanged?.(next);
  }

  async function invite(target: School) {
    setMessage(SHARE_MESSAGES[await shareInvite(target)]);
  }

  async function leave() {
    await leaveSchool().catch(() => undefined);
    changed(null);
    setMessage("학교에서 나왔어요.");
  }

  if (school === undefined) return <SkeletonCard lines={1} button />;

  if (school && !choosing) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <p className="text-[13px] text-slate-500">우리 학교</p>
        <div className="mt-0.5 flex items-center justify-between gap-3">
          <p className="truncate text-[19px] font-bold">{school.name || "이름 없는 학교"}</p>
          <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[15px] font-bold tracking-widest text-slate-700">
            {school.code}
          </span>
        </div>
        <button
          type="button"
          onClick={() => invite(school)}
          className="mt-4 h-12 w-full rounded-xl bg-blue-700 text-[15px] font-semibold text-white active:bg-blue-800"
        >
          친구 초대하기
        </button>
        <div className="mt-2 flex justify-center gap-4 text-[13px] font-medium text-slate-700">
          <button type="button" onClick={() => setChoosing(true)}>
            학교 바꾸기
          </button>
          <button type="button" onClick={leave}>
            학교 나가기
          </button>
        </div>
        {message && <p className="mt-2 text-center text-[13px] text-slate-600">{message}</p>}
        {founded ? (
          <SecretLine id="legend-begins" text="한 학교의 전설이 시작됐다" />
        ) : (
          <SecretLine id="first-spark" text="작은 불이 붙었다" />
        )}
      </section>
    );
  }

  return (
    <section className="space-y-5 rounded-2xl bg-slate-100 px-5 py-5">
      <div>
        <p className="text-[17px] font-bold">우리 학교 들어가기</p>
        <p className="mt-1 text-[14px] text-slate-600">
          같은 학교 친구들끼리 많이 궁금해한 소문을 같이 봐요. 누가 등록했는지는 보이지 않아요.
        </p>
      </div>
      <JoinByCode onJoined={changed} />
      <div className="flex items-center gap-3 text-[12px] text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        코드가 없으면
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <CreateSchool
        onJoined={changed}
        onInvite={(created) => {
          setFounded(true);
          invite(created);
        }}
      />
      {choosing && (
        <button type="button" onClick={() => setChoosing(false)} className="w-full text-[13px] font-medium text-slate-600">
          취소
        </button>
      )}
      {message && <p className="text-center text-[13px] text-slate-600">{message}</p>}
    </section>
  );
}

function JoinByCode({ onJoined }: { onJoined: (school: School) => void }) {
  const [code, setCode] = useState("");
  const [found, setFound] = useState<School | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function handleCheck(event: FormEvent) {
    event.preventDefault();
    setWorking(true);
    setError(null);
    const school = await findSchool(code).catch(() => null);
    setFound(school);
    if (!school) setError("없는 학교 코드예요. 다시 확인해 주세요.");
    setWorking(false);
  }

  async function handleJoin() {
    if (!found) return;
    setWorking(true);
    const joined = await joinSchool(found.code).catch(() => null);
    setWorking(false);
    if (joined) onJoined(joined);
    else setError("들어가지 못했어요. 다시 해 주세요.");
  }

  if (found) {
    return (
      <div className="rounded-xl bg-white px-4 py-4">
        <p className="text-[15px]">
          <b>{found.name}</b> 맞나요?
        </p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={handleJoin} disabled={working} className={`${BUTTON} flex-1 bg-blue-700 text-white`}>
            들어가기
          </button>
          <button type="button" onClick={() => setFound(null)} className={`${BUTTON} bg-slate-100 text-slate-700`}>
            아니에요
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleCheck}>
      <label className="text-[14px] font-medium text-slate-600" htmlFor="school-code">
        학교 코드가 있어요
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="school-code"
          value={code}
          onChange={(event) => setCode(normalizeSchoolCode(event.target.value))}
          placeholder="예: DAESIN"
          autoComplete="off"
          autoCapitalize="characters"
          className={`${INPUT} bg-white font-mono tracking-widest uppercase`}
        />
        <button type="submit" disabled={working || code.length !== SCHOOL_CODE_LENGTH} className={`${BUTTON} bg-slate-900 text-white`}>
          확인
        </button>
      </div>
      {error && <p className="mt-1.5 text-[13px] text-red-500">{error}</p>}
    </form>
  );
}

function CreateSchool({
  onJoined,
  onInvite,
}: {
  onJoined: (school: School) => void;
  onInvite: (school: School) => void;
}) {
  const [name, setName] = useState("");
  // 코드는 처음부터 자동으로 채워 두고, 학생이 고칠 수 있다.
  const [code, setCode] = useState(() => suggestSchoolCode());
  const [existing, setExisting] = useState<School | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const canCreate = name.trim().length >= 2 && code.length === SCHOOL_CODE_LENGTH && !working;

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!canCreate) return;
    setWorking(true);
    setError(null);
    const result = await createSchool(name, code).catch(() => ({ status: "failed" as const }));
    setWorking(false);
    if (result.status === "created") {
      onJoined(result.school);
      onInvite(result.school);
    } else if (result.status === "existed") {
      setExisting(result.school);
    } else if (result.status === "code_taken") {
      setError("이미 다른 학교가 쓰는 코드예요. 다른 코드로 바꿔 주세요.");
    } else if (result.status === "invalid_code") {
      setError("코드는 영어 대문자와 숫자 6자리예요.");
    } else if (result.status === "too_many") {
      setError("오늘은 학교를 더 만들 수 없어요.");
    } else if (result.status === "blocked" || result.status === "paused") {
      setError(BLOCK_MESSAGES[result.status]);
    } else if (result.status === "hidden_school") {
      setError("이 이름으로는 만들 수 없어요. 다른 이름을 적어 주세요.");
    } else if (result.status === "invalid_name") {
      setError("학교 이름은 2~30자로 적어 주세요.");
    } else {
      setError("만들지 못했어요. 다시 해 주세요.");
    }
  }

  async function joinExisting() {
    if (!existing) return;
    setWorking(true);
    const joined = await joinSchool(existing.code).catch(() => null);
    setWorking(false);
    if (joined) onJoined(joined);
  }

  if (existing) {
    return (
      <div className="rounded-xl bg-white px-4 py-4">
        <p className="text-[15px]">
          <b>{existing.name}</b>는 이미 있어요. 코드는 <span className="font-mono font-bold">{existing.code}</span>예요.
        </p>
        <button
          type="button"
          onClick={joinExisting}
          disabled={working}
          className={`${BUTTON} mt-3 w-full bg-blue-700 text-white`}
        >
          여기로 들어가기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleCreate} className="space-y-3">
      <p className="text-[14px] font-medium text-slate-600">우리 학교 코드 만들기</p>
      <input
        aria-label="학교 이름"
        value={name}
        onChange={(event) => setName(event.target.value.slice(0, 30))}
        placeholder="학교 이름 (예: 대신고, 한빛중)"
        autoComplete="off"
        className={`${INPUT} w-full bg-white`}
      />
      <div>
        <div className="flex gap-2">
          <input
            aria-label="학교 코드"
            value={code}
            onChange={(event) => setCode(normalizeSchoolCode(event.target.value))}
            autoComplete="off"
            autoCapitalize="characters"
            className={`${INPUT} bg-white font-mono tracking-[0.25em] uppercase`}
          />
          <button
            type="button"
            onClick={() => setCode(suggestSchoolCode())}
            className={`${BUTTON} bg-white text-slate-700`}
          >
            다시 뽑기
          </button>
        </div>
        <p className="mt-1.5 text-[12px] text-slate-600">
          자동으로 만든 코드예요. 영어 대문자와 숫자 6자리로 바꿀 수 있어요. 예: DAESIN
        </p>
      </div>
      <button type="submit" disabled={!canCreate} className={`${BUTTON} w-full bg-slate-900 text-white`}>
        {working ? "만드는 중" : "학교 코드 만들기"}
      </button>
      {error && <p className="text-[13px] text-red-500">{error}</p>}
    </form>
  );
}
