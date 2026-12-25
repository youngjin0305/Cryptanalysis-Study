# Cryptanalysis-Study
암호 분석 공부

차분 분석을 공부하는 학습 사이트입니다. HTML, CSS, JavaScript로 만들었습니다. `index.html`을 브라우저로 열면 됩니다. 설치나 서버는 필요 없습니다.

## 구성

| 위치 | 내용 |
| --- | --- |
| `index.html` | 전체 로드맵 |
| `lessons/` | 강의 페이지 (현재 1~4강, 6~10강) |
| `code/` | 파이썬 실습 코드와 풀이 |
| `assets/js/course.js` | 강의 목록, 절 제목, 문제 id, 용어 설명 |
| `assets/js/ciphers.js` | SPN, AES, DES, Mini-AES 계산 |
| `assets/js/site.js` | 목차, 채점, 반복 연습, 공통 화면 부품 |
| `assets/js/trail.js` | 차분 경로 그림 |
| `assets/js/lessonN.js` | 강의별 실습 도구와 문제 |

## 강의 추가하기

1. `lessons/`의 기존 페이지를 복사해 `data-lesson` 번호와 본문을 바꿉니다.
2. `assets/js/lessonN.js`에 실습 도구와 문제를 씁니다. 본문의 `data-quiz="id"` 자리에 문제가 들어갑니다.
3. `assets/js/course.js`에서 해당 강의에 `file`, `sections`, `problems`를 채웁니다. 로드맵과 목차에 자동으로 연결됩니다.

푼 문제 기록은 브라우저의 localStorage에 저장됩니다. 글꼴 Pretendard와 IBM Plex Mono는 SIL Open Font License로 배포되며, 라이선스는 `assets/fonts/`에 있습니다.
