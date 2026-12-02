"use client";

import { useEffect, useState } from "react";
import { SecretLine } from "./secret-line";

// 화면이 넘어가며 로딩될 때 10번 중 1번쯤 숨긴 문장을 흐리게 보여준다 (다이아 칭호 힌트)
export function LoadingLine() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(Math.random() < 0.1), 0);
    return () => clearTimeout(t);
  }, []);
  return show ? <SecretLine id="eternal-flame" text="그 불은 꺼지지 않았고" /> : null;
}
