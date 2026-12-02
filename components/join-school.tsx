"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMySchool, joinSchool, type School } from "@/lib/schools";

// 초대 링크로 들어왔을 때: "○○ 팩트알림에 들어오세요"
export function JoinSchool({ school, inviter = null }: { school: School | null; inviter?: string | null }) {
  const router = useRouter();
  const [mine, setMine] = useState<School | null | undefined>(undefined);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getMySchool()
      .then(setMine)
      .catch(() => setMine(null));
  }, []);

  if (!school) {
    return (
      <div className="pt-6 text-center">
        <h1 className="text-[22px] font-bold">없는 학교 코드예요</h1>
        <p className="mt-2 text-[15px] text-slate-500">초대한 친구에게 코드를 다시 물어봐 주세요.</p>
        <Link href="/school" className="mt-8 inline-block font-semibold text-blue-600">
          우리 학교 화면으로 가기
        </Link>
      </div>
    );
  }

  async function handleJoin() {
    if (!school) return;
    setWorking(true);
    setFailed(false);
    const joined = await joinSchool(school.code, inviter).catch(() => null);
    if (joined) {
      router.replace("/school");
      return;
    }
    setFailed(true);
    setWorking(false);
  }

  const already = mine?.code === school.code;
  const switching = mine && !already;

  return (
    <div className="pt-4">
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-8 text-white">
        <div aria-hidden className="absolute -top-16 -right-10 h-48 w-48 rounded-full bg-blue-600/40 blur-3xl" />
        <div className="relative">
          <p className="text-[14px] font-semibold text-blue-300">친구가 초대했어요</p>
          <h1 className="mt-2 text-[26px] leading-snug font-bold">
            {school.name}
            <br />
            팩트알림에 들어오세요
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-300">
            우리 학교에서 도는 소문이 진짜인지 같이 확인해요. 누가 등록했는지는 서로 보이지 않아요.
          </p>
          <p className="mt-5 inline-block rounded-xl bg-white/10 px-4 py-2 font-mono text-[18px] font-bold tracking-[0.3em]">
            {school.code}
          </p>
        </div>
      </section>

      <div className="mt-6 space-y-3">
        {already ? (
          <>
            <p className="text-center text-[15px] text-slate-600">이미 {school.name}에 들어와 있어요.</p>
            <Link
              href="/school"
              className="flex h-14 items-center justify-center rounded-2xl bg-blue-600 text-[17px] font-semibold text-white"
            >
              우리 학교 보러 가기
            </Link>
          </>
        ) : (
          <>
            {switching && (
              <p className="text-center text-[14px] text-slate-500">
                지금은 {mine.name || mine.code}에 들어가 있어요. 들어가면 학교가 바뀌어요.
              </p>
            )}
            <button
              type="button"
              onClick={handleJoin}
              disabled={working || mine === undefined}
              className="h-14 w-full rounded-2xl bg-blue-600 text-[17px] font-semibold text-white active:bg-blue-700 disabled:opacity-50"
            >
              {working ? "들어가는 중" : `${school.name} 들어가기`}
            </button>
            {failed && <p className="text-center text-[13px] text-red-500">들어가지 못했어요. 다시 해 주세요.</p>}
          </>
        )}
        <Link href="/" className="block text-center text-[14px] font-medium text-slate-500">
          팩트알림이 뭔지 먼저 볼래요
        </Link>
      </div>
    </div>
  );
}
