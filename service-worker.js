// 캐시 이름 정의
const CACHE_NAME = 'lotto-app-cache-v1';

// 캐시할 파일 목록
const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// 서비스 워커 설치 이벤트 리스너
// 이곳에서 캐시를 초기화하고 기본 파일들을 추가합니다.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('캐시가 성공적으로 열렸습니다.');
        // 필수 애셋들을 캐시에 추가합니다.
        return cache.addAll(urlsToCache);
      })
  );
});

// 서비스 워커 fetch 이벤트 리스너
// 네트워크 요청이 발생할 때마다 실행되며, 캐시 우선 전략을 사용합니다.
self.addEventListener('fetch', event => {
  event.respondWith(
    // 먼저 캐시에서 일치하는 응답을 찾습니다.
    caches.match(event.request)
      .then(response => {
        // 캐시에 응답이 있으면 그것을 반환합니다.
        if (response) {
          return response;
        }
        // 캐시에 없으면 네트워크로 요청을 보냅니다.
        return fetch(event.request);
      })
  );
});
