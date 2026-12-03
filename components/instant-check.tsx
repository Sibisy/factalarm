import { getPartLabel, PART_STATUS_VIEW, type Breakdown } from "@/lib/breakdown";
import { SIGNAL_LABELS } from "@/lib/correction";

const SOURCE_RELATION = {
  refutes: { label: "반대", color: "text-red-600" },
  supports: { label: "같은 내용", color: "text-blue-700" },
} as const;

export function InstantCheck({
  breakdown,
  pressName,
}: {
  breakdown: Breakdown;
  pressName: (press: string) => string;
}) {
  const { parts, signals, articleCount } = breakdown;

  return (
    <section className="rounded-2xl border border-slate-200 px-5 py-4">
      <h2 className="text-[17px] font-bold">등록하자마자 확인한 것</h2>
      <p className="mt-1 text-[13px] text-slate-600">
        {parts.length > 1 ? `소문을 주장 ${parts.length}개로 나눠서, ` : ""}
        이미 나온 기사 {articleCount}건과 맞춰 봤어요.
      </p>

      <ol className="mt-2 divide-y divide-slate-100">
        {parts.map((part, index) => (
          <li key={`${index}-${part.text}`} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[15px] leading-snug font-semibold">{part.text}</p>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[12px] font-semibold ${PART_STATUS_VIEW[part.status].color}`}
              >
                {getPartLabel(part)}
              </span>
            </div>
            {part.sources.length > 0 && (
              <details className="mt-1.5">
                <summary className="text-[13px] font-medium text-slate-600">
                  근거 기사 {part.sources.length}건
                </summary>
                <ul className="mt-2 space-y-2">
                  {part.sources.map((source) => (
                    <li key={source.url} className="text-[13px] leading-snug">
                      <span className={`font-semibold ${SOURCE_RELATION[source.relation].color}`}>
                        {SOURCE_RELATION[source.relation].label}
                      </span>{" "}
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-800 underline decoration-slate-300 underline-offset-2"
                      >
                        {source.title}
                      </a>
                      <span className="text-slate-600"> · {pressName(source.press)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ol>

      {signals.length > 0 && (
        <div className="mt-1 rounded-xl bg-amber-50 px-4 py-3">
          <p className="text-[14px] font-semibold text-amber-900">소문 문장에서 눈에 띄는 점</p>
          <ul className="mt-1 space-y-0.5 text-[14px] text-amber-900">
            {signals.map((signal) => (
              <li key={signal}>· {SIGNAL_LABELS[signal]}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-[12px] text-slate-500">
        AI가 기사 제목과 요약만 보고 맞춰 본 결과라 틀릴 수 있어요.
      </p>
    </section>
  );
}
