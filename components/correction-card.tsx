import { SIGNAL_LABELS, type Correction } from "@/lib/correction";

export type CorrectionSource = { press: string; url?: string };

export function CorrectionCard({
  correction,
  sources,
}: {
  correction: Correction;
  sources: CorrectionSource[];
}) {
  return (
    <section className="space-y-4 rounded-2xl bg-amber-50 px-4 py-4">
      <div>
        <h2 className="text-lg font-bold">실제로는</h2>
        <p className="mt-1">{correction.explanation}</p>
      </div>

      {sources.length > 0 && (
        <p className="text-sm text-slate-700">
          근거:{" "}
          {sources.map(({ press, url }, index) => (
            <span key={`${press}-${index}`}>
              {index > 0 && ", "}
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
                  {press}
                </a>
              ) : (
                press
              )}
            </span>
          ))}
        </p>
      )}

      <div>
        <h3 className="font-bold">이런 유형의 소문에서 흔한 신호</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {correction.signals.map((signal) => (
            <li key={signal} className="rounded-full bg-white px-3 py-1 text-sm font-semibold">
              ⚑ {SIGNAL_LABELS[signal]}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
