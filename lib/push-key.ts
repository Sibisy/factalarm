// VAPID 공개키(base64url)를 바이트로 바꾼다.
export function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

// 기기에 남은 구독이 지금 서버 키로 만든 것인지 확인한다.
// 키를 바꾼 뒤 예전 구독으로는 알림이 오지 않으므로, 다르면 다시 구독해야 한다.
export function isSameServerKey(subscribedKey: ArrayBuffer | null, currentKey: Uint8Array): boolean {
  if (subscribedKey === null) return false;
  const subscribed = new Uint8Array(subscribedKey);
  return subscribed.length === currentKey.length && subscribed.every((byte, i) => byte === currentKey[i]);
}
