import { SIGNAL_LABELS, type Correction } from "@/lib/correction";
import { toPlainText } from "@/lib/plain-text";

export type CorrectionSource = { press: string; url?: string };

export function CorrectionCard({
  correction,
  sources,
}: {
  correction: Correction;
  sources: CorrectionSource[];
}) {
  return (
    <section className="space-y-4 border-2 border-slate-900 px-4 py-4">
      <div>
        <h2 className="border-b border-slate-900 pb-1 text-xl font-black">실제로는</h2>
        <p className="mt-2 leading-relaxed">{toPlainText(correction.explanation)}</p>
      </div>

      {sources.length > 0 && (
        <p className="text-sm text-slate-700">
          출처:{" "}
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
        <h3 className="font-bold">이런 소문에서 자주 보이는 특징</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {correction.signals.map((signal) => (
            <li key={signal} className="border border-slate-400 bg-slate-50 px-2 py-0.5 text-sm font-semibold">
              ⚑ {SIGNAL_LABELS[signal]}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
