"use client";

import { useState, useSyncExternalStore } from "react";
import { getPrivacySettings, getServerPrivacySettings, subscribePrivacy } from "@/lib/privacy-mode";

// 소문 문장. 사생활 보호 모드면 흐리게 가리고, 꾹 누르는 동안만 보여준다.
export function PrivateText({ children, className = "" }: { children: string; className?: string }) {
  const { blur } = useSyncExternalStore(subscribePrivacy, getPrivacySettings, getServerPrivacySettings);
  const [peek, setPeek] = useState(false);

  if (!blur) return <span className={className}>{children}</span>;

  const hidden = !peek;
  return (
    <span
      className={`${className} relative select-none [-webkit-touch-callout:none]`}
      onPointerDown={() => setPeek(true)}
      onPointerUp={() => setPeek(false)}
      onPointerLeave={() => setPeek(false)}
      onPointerCancel={() => setPeek(false)}
      onContextMenu={(event) => event.preventDefault()}
      aria-label={hidden ? "가려진 소문. 꾹 누르면 보여요" : undefined}
    >
      <span className={`transition-[filter] duration-150 ${hidden ? "blur-[6px]" : ""}`} aria-hidden={hidden}>
        {children}
      </span>
      {hidden && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">꾹 눌러서 보기</span>
        </span>
      )}
    </span>
  );
}
