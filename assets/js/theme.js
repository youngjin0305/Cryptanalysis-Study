/* 화면이 그려지기 전에 색 테마를 정한다 */
(() => {
  let t;
  try { t = JSON.parse(localStorage.getItem('cryptanalysis-study'))?.theme; } catch { /* 저장된 값 없음 */ }
  document.documentElement.dataset.theme = t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
