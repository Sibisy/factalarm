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
    <section className="space-y-4 rounded-2xl bg-slate-900 px-5 py-5 text-white">
      <div>
        <h2 className="text-[17px] font-bold text-blue-300">실제로는</h2>
        <p className="mt-2 text-[16px] leading-relaxed text-white">{toPlainText(correction.explanation)}</p>
      </div>

      {sources.length > 0 && (
        <p className="text-[13px] text-slate-300">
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
        <h3 className="text-[14px] font-semibold text-slate-300">이런 소문에서 자주 보이는 특징</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {correction.signals.map((signal) => (
            <li key={signal} className="rounded-md bg-white/10 px-2 py-1 text-[13px] font-semibold text-white">
              {SIGNAL_LABELS[signal]}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
