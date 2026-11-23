"use client";

import { useSyncExternalStore } from "react";
import { now } from "@/lib/clock";

const FORMAT = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
  timeZone: "Asia/Seoul",
});

const subscribe = () => () => {};
const getToday = () => FORMAT.format(now());
const getServerToday = () => " ";

// 홈은 미리 만들어 두는 페이지라, 날짜는 브라우저에서 연 순간의 날짜로 채운다.
export function MastheadDate() {
  return <span>{useSyncExternalStore(subscribe, getToday, getServerToday)}</span>;
}
