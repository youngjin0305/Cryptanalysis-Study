/* 모든 페이지의 body 끝에서 부르는 유일한 스크립트. body의 data-subject, data-lesson을 보고 필요한 파일을 순서대로 부른다.
   새 분야를 만들면 아래 목록에 한 줄을 추가한다. scripts는 그 분야의 모든 페이지가 쓰는 js/ 파일이다.
   file://로 열어도 동작하도록 모듈(import) 대신 script 태그를 쓴다. */
const FOLDERS = {
  'cryptoanalysis': ['ciphers.js', 'widgets.js', 'trail.js'],
  'paper-writing': ['fields.js'],
  'neural-cryptanalysis': ['common.js'],
  'ai-quantization': ['common.js'],
};
const SUBJECTS = {}; // 각 분야의 course.js가 자기 정보를 넣는다
const ROOT = new URL('../../', document.currentScript.src).href;
{
  const { subject, lesson } = document.body.dataset;
  const files = ['dom', 'store', 'quiz', 'widgets'].map((f) => `assets/js/${f}.js`);
  files.push(...Object.keys(FOLDERS).map((f) => `${f}/course.js`), 'assets/js/nav.js');
  if (subject) files.push(...FOLDERS[subject].map((f) => `${subject}/js/${f}`));
  files.push(lesson ? `${subject}/js/lesson${lesson}.js` : 'assets/js/home.js');
  for (const f of files) document.write(`<script src="${ROOT}${f}"><\/script>`);
}
