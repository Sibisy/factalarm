// 현재 시각은 반드시 이 함수로 얻는다. 시연 모드에서는 주장별로 시간을 앞당길 수 있다.
export function now(demoOffsetHours = 0): Date {
  const offsetHours = process.env.DEMO_MODE === "true" ? demoOffsetHours : 0;
  return new Date(Date.now() + offsetHours * 60 * 60 * 1000);
}
