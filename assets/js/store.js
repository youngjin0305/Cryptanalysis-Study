/* 저장: 푼 문제(solved), 반복 연습(drills), 메모(notes), 분야별로 마지막에 본 강의(last). 이 브라우저의 localStorage에 둔다.
   이름을 바꾸면 지금까지의 기록을 읽지 못하므로 그대로 둔다. */
const Store = (() => {
  const KEY = 'cryptanalysis-study';
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 저장소를 못 쓰면 이번 방문 동안만 기억한다 */ }
  data.solved ||= {}; data.drills ||= {}; data.notes ||= {};
  // 폴더를 나누기 전에는 last가 암호 분석의 강의 번호였다
  if (typeof data.last !== 'object') data.last = { 'cryptoanalysis': data.last, 'paper-writing': data['last-papers'] };
  delete data['last-papers'];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 위와 같음 */ } };
  return {
    data, save,
    solve(id) { if (data.solved[id]) return; data.solved[id] = 1; save(); document.dispatchEvent(new CustomEvent('progress')); },
    count: (lesson) => (lesson.problems || []).filter((id) => data.solved[id]).length,
    note(id, v) { data.notes[id] = v; save(); },
    visit(subject, no) { data.last[subject] = no; data.recent = subject; save(); },
    // 한 분야의 기록만 지운다
    reset(subject) {
      const mine = new RegExp(`^${SUBJECTS[subject].prefix}\\d`);
      for (const box of [data.solved, data.drills, data.notes]) for (const id of Object.keys(box)) if (mine.test(id)) delete box[id];
      delete data.last[subject]; if (data.recent === subject) delete data.recent; save();
    },
  };
})();
