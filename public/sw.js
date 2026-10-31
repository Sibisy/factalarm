// 앱 설치(PWA)의 기반이 되는 service worker. 푸시 알림 처리는 5단계에서 추가한다.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
