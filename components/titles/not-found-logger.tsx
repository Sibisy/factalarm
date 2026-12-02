"use client";

import { useEffect } from "react";
import { logActivity } from "@/lib/titles/client";

// 없는 페이지에 들어오면 기록한다 (숨은 칭호 길잃은자)
export function NotFoundLogger() {
  useEffect(() => {
    logActivity("not_found");
  }, []);
  return null;
}
