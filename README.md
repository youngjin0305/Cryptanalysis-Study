# 통합 학습

여러 분야를 공부하는 학습 사이트입니다. HTML, CSS, JavaScript로 만들었습니다. `index.html`을 브라우저로 열면 됩니다. 설치나 서버는 필요 없습니다.

| 분야 | 첫 화면 | 내용 |
| --- | --- | --- |
| 암호 분석 | `cryptanalysis.html` | 차분 분석 10강, 파이썬 실습 |
| 논문 작성법 | `papers.html` | 읽기, 주장, 구조, 문단, 보안 논문의 기준, 채점, 쓰기 7강 |

## 구성

| 위치 | 내용 |
| --- | --- |
| `index.html` | 모든 분야를 모은 첫 화면 |
| `lessons/` | 암호 분석 강의 (1~10강) |
| `papers/` | 논문 작성법 강의 (1~7강) |
| `code/` | 암호 분석 파이썬 실습 코드와 풀이 |
| `assets/js/course.js` | 암호 분석의 강의 목록, 절 제목, 문제 id, 용어 설명 |
| `assets/js/papers-course.js` | 논문 작성법의 강의 목록, 절 제목, 문제 id, 용어 설명 |
| `assets/js/site.js` | 목차, 채점, 반복 연습, 공통 화면 부품 |
| `assets/js/hub.js`, `home.js` | 전체 첫 화면, 분야별 첫 화면 |
| `assets/js/lessonN.js` | 암호 분석 강의별 실습 도구와 문제 |
| `assets/js/papers.js` | 논문 작성법의 메모, 채점표, 문제 |
| `assets/js/ciphers.js`, `trail.js` | SPN, AES, DES, Mini-AES 계산과 차분 경로 그림 |

## 강의 추가하기

1. 같은 분야의 기존 페이지를 복사해 `data-lesson` 번호와 본문을 바꿉니다.
2. 실습 도구와 문제를 씁니다. 암호 분석은 `assets/js/lessonN.js`, 논문 작성법은 `assets/js/papers.js`입니다. 본문의 `data-quiz="id"` 자리에 문제가 들어갑니다.
3. 그 분야의 강의 목록 파일에 `file`, `sections`, `problems`를 채웁니다. 로드맵과 목차에 자동으로 연결됩니다.

## 분야 추가하기

1. `papers-course.js`를 본떠 `SUBJECTS.새이름`을 등록하는 파일을 만듭니다. `prefix`는 문제 id의 첫 글자이며 다른 분야와 겹치면 안 됩니다.
2. `papers.html`을 본떠 첫 화면을, 새 폴더에 강의 페이지를 만들고 `data-subject`에 새 이름을 적습니다.
3. `index.html`에 1번 파일을 불러오는 `<script>` 한 줄을 추가합니다. 카드는 자동으로 생깁니다.

푼 문제와 메모는 브라우저의 localStorage에 저장됩니다. 글꼴 Pretendard와 IBM Plex Mono는 SIL Open Font License로 배포되며, 라이선스는 `assets/fonts/`에 있습니다.
