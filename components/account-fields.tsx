"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

const INPUT =
  "h-14 w-full rounded-xl bg-slate-100 px-4 text-[16px] text-slate-900 outline-none placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  hint?: ReactNode;
  invalid?: boolean;
};

export function TextField({ label, hint, invalid, ...input }: FieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-medium text-slate-600">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={invalid || undefined}
        className={`${INPUT} ${invalid ? "ring-2 ring-red-400 focus:ring-red-400" : ""}`}
        {...input}
      />
      {hint && <div className="mt-1.5 min-h-5 text-[13px]">{hint}</div>}
    </div>
  );
}

export function PasswordField({ label, hint, invalid, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-medium text-slate-600">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={invalid || undefined}
          className={`${INPUT} pr-16 ${invalid ? "ring-2 ring-red-400 focus:ring-red-400" : ""}`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-slate-500 active:bg-slate-200"
        >
          {visible ? "숨기기" : "보기"}
        </button>
      </div>
      {hint && <div className="mt-1.5 min-h-5 text-[13px]">{hint}</div>}
    </div>
  );
}

export function CheckItem({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 ${ok ? "text-blue-600" : "text-slate-400"}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </span>
  );
}

export function SubmitButton({ disabled, children }: { disabled: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="h-14 w-full rounded-2xl bg-blue-600 text-[17px] font-semibold text-white active:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"
    >
      {children}
    </button>
  );
}
