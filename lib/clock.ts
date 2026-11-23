// 현재 시각은 반드시 이 함수로 얻는다. 시연 모드에서는 주장별로 시간을 앞당길 수 있다.
// 브라우저에서는 DEMO_MODE를 읽을 수 없으므로, 서버가 넘겨준 시연 모드 여부를 demoMode로 받는다.
export function now(demoOffsetHours = 0, demoMode = process.env.DEMO_MODE === "true"): Date {
  const offsetHours = demoMode ? demoOffsetHours : 0;
  return new Date(Date.now() + offsetHours * 60 * 60 * 1000);
}
