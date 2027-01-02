# 통합 학습

여러 분야를 공부하는 학습 사이트입니다. HTML, CSS, JavaScript로 만들었습니다. `index.html`을 브라우저로 열면 됩니다. 설치나 서버는 필요 없습니다.

| 분야 | 폴더 | 내용 |
| --- | --- | --- |
| 암호 분석 | `cryptoanalysis/` | 차분 분석 10강, 파이썬 실습 |
| 논문 작성법 | `paper-writing/` | 읽기, 주장, 구조, 문단, 보안 논문의 기준, 채점, 쓰기 7강 |
| 신경망 암호 분석 | `neural-cryptanalysis/` | 신경망 구별자, 키 복구, 발전 흐름, 연구 주제 8강, 파이썬 실습 |
| AI 모델 양자화 | `ai-quantization/` | 균일 양자화, PTQ(GPTQ, AWQ), 회전, QAT, 수 형식, 발전 흐름, 보안과 연구 주제 9강, 파이썬 실습 |

## 구성

분야마다 폴더가 하나씩 있고, 안쪽 구성은 같습니다. 여러 분야가 함께 쓰는 것만 `assets/`에 둡니다.

```
index.html            모든 분야를 모은 첫 화면
assets/
  css/main.css        아래 파일을 모아 불러온다
    tokens.css        글꼴, 색, 분야별 색
    base.css          글, 버튼, 입력 칸
    layout.css        머리말, 목차, 강의 화면, 찾기, 이전·다음
    components.css    표, 수식, 실습 도구, 문제
    home.css          첫 화면
  js/boot.js          분야 목록. 페이지에 필요한 스크립트를 순서대로 부른다
    theme.js          밝은 화면, 어두운 화면
    dom.js            화면 요소를 만드는 함수
    store.js          풀이 기록과 메모 저장
    nav.js            페이지 이동, 찾기, 용어 설명
    quiz.js           채점과 반복 연습
    widgets.js        막대, 슬라이더 같은 공통 부품
    home.js           첫 화면
<분야>/
  index.html          분야 첫 화면
  course.js           강의 목록, 절 제목, 문제 id, 용어 설명
  style.css           이 분야에서만 쓰는 모양
  cover.svg           전체 첫 화면에 나오는 그림
  lessons/            강의 페이지
  js/lessonN.js       N강의 실습 도구와 문제
  code/               파이썬 실습 코드 (암호 분석, 신경망 암호 분석, AI 모델 양자화)
```

## 강의 추가하기

1. `lessons/`의 기존 페이지를 복사해 `data-lesson` 번호와 본문을 바꿉니다.
2. `js/lessonN.js`에 실습 도구와 문제를 씁니다. 본문의 `data-quiz="id"` 자리에 문제가 들어갑니다.
3. `course.js`에 `file`, `sections`, `problems`를 채웁니다. 목차, 찾기, 이전·다음에 자동으로 연결됩니다.

## 분야 추가하기

1. `paper-writing/`의 구성을 본떠 새 폴더를 만듭니다. `course.js`의 `prefix`는 문제 id의 첫 글자이며 다른 분야와 겹치면 안 됩니다.
2. `assets/js/boot.js`의 `FOLDERS`에 폴더 이름을 한 줄 추가합니다. 첫 화면과 머리말에 자동으로 나옵니다.
3. `assets/css/tokens.css`에 새 분야의 색을 정합니다.

## 실습 코드

`cryptoanalysis/code/`는 파이썬과 numpy만 있으면 됩니다. `neural-cryptanalysis/code/`는 numpy와 PyTorch(`pip install numpy torch`)가 필요하며, 모두 GPU 없이 CPU에서 몇 분 안에 끝나도록 크기를 줄였습니다. `ai-quantization/code/`는 1~5강과 7강이 numpy만, 6강과 9강이 PyTorch까지 필요합니다(6강은 신경망 암호 분석의 구별자를 CPU에서 1~2분 학습해 씁니다). 학습한 모형(`nd5.pt` 등)과 결과 파일은 실행한 폴더에 생깁니다.

## 페이지 이동

`Ctrl+K`로 모든 분야의 강의와 절을 찾습니다. 강의 화면에서는 `←`, `→`로 이전, 다음 강의로 갑니다.

푼 문제와 메모는 브라우저의 localStorage에 저장됩니다. 글꼴 Pretendard와 IBM Plex Mono는 SIL Open Font License로 배포되며, 라이선스는 `assets/fonts/`에 있습니다.
