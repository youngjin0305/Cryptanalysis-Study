(() => {
  const RUBRIC = [
    ['주장', '핵심 주장을 한 문장으로 옮길 수 있고, 반박이 가능하다'],
    ['중요성', '누구에게 왜 중요한지 서론에서 드러난다'],
    ['새로움', '가장 가까운 선행 연구와의 차이를 구체적으로 밝힌다'],
    ['근거', '서론의 모든 기여에 대응하는 증명, 실험, 사례가 있다'],
    ['방법', '선택의 이유가 있고, 다른 사람이 재현할 수 있다'],
    ['위협 모델 또는 전제', '공격자의 목표, 지식, 능력이나 증거 수집 조건이 명시된다'],
    ['평가의 현실성', '데이터, 비교 대상, 지표가 실제 사용 환경에 맞는다'],
    ['반론과 한계', '결론을 바꿀 수 있는 한계를 스스로 밝힌다'],
    ['윤리와 공개', '취약점 공개, 개인정보, 산출물 공개를 다룬다'],
    ['명료성', '주제문만 이어 읽어도 논증이 따라온다'],
  ];
  at('tool-rubric', '논문 평가 기준표', (n) => {
    const blank = (name = '') => ({ name, score: {}, why: {} });
    const sheets = note('p6-sheets', [blank('Imperfect Forward Secrecy'), blank('Beyond Timestamps'), blank('Obfuscated Gradients')]);
    let cur = 0;
    const save = () => Store.note('p6-sheets', sheets);
    const pick = el('select', { 'aria-label': '채점할 논문', onchange: () => { cur = Number(pick.value); draw(); } });
    const name = el('input', { type: 'text', 'aria-label': '논문 제목', placeholder: '논문 제목', oninput: () => { sheets[cur].name = name.value; save(); list(); } });
    const list = () => { pick.replaceChildren(...sheets.map((s, i) => el('option', { value: i, selected: i === cur }, `${i + 1}. ${s.name || '제목 없음'}`))); };
    const sum = el('div', { class: 'result', role: 'status' }), items = el('div');
    const total = () => {
      const s = sheets[cur], done = RUBRIC.filter((_, i) => s.score[i] != null).length;
      const zero = RUBRIC.filter((_, i) => s.score[i] === 0).map(([t]) => t);
      sum.replaceChildren(el('b', {}, `${RUBRIC.reduce((a, _, i) => a + (s.score[i] || 0), 0)} / 20점`), ` · ${done}/10개 항목 채점${zero.length ? ` · 0점: ${zero.join(', ')}` : ''}`);
    };
    const draw = () => {
      const s = sheets[cur];
      name.value = s.name; list(); total();
      items.replaceChildren(...RUBRIC.map(([title, want], i) => {
        const why = el('textarea', { rows: 1, placeholder: '근거가 된 문장이나 쪽수', 'aria-label': `${title}의 근거`, oninput: () => { s.why[i] = why.value; save(); } });
        why.value = s.why[i] || '';
        return el('div', { class: 'rubric-item' }, el('p', {}, el('b', {}, `${i + 1}. ${title}`), el('br'), want),
          chips(['0 없음', '1 부분적', '2 충분함'], s.score[i] ?? -1, (v) => { s.score[i] = v; save(); total(); }).node, why);
      }));
    };
    const text = () => {
      const s = sheets[cur], cell = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
      return [`## ${s.name || '제목 없음'}`, '', '| 항목 | 점수 | 근거 |', '| --- | --- | --- |', ...RUBRIC.map(([t], i) => `| ${i + 1}. ${t} | ${cell(s.score[i])} | ${cell(s.why[i])} |`)].join('\n');
    };
    n.append(el('div', { class: 'row' }, pick, button('새 논문 추가', () => { sheets.push(blank()); cur = sheets.length - 1; save(); draw(); name.focus(); }, true)),
      el('div', { class: 'row' }, el('span', { class: 'sheet-name' }, name)), sum, items, el('div', { class: 'row' }, copyBtn(text)));
    draw();
  });
  at('tool-review', '심사평', (n) => {
    const parts = ['요약', '강점', '약점', '저자에게 할 질문'];
    n.append(...parts.map((p, i) => memo(`p6-review${i}`, p, '', 3)));
    n.append(el('div', { class: 'row' }, copyBtn(() => parts.map((p, i) => `### ${p}\n\n${note(`p6-review${i}`, '')}`).join('\n\n'))));
  });

  mountQuizzes({
    'p6-score': { q: '"3. 새로움"에 2점을 주려고 합니다. 근거로 가장 알맞은 것은 무엇인가요?', choices: [
      ['2쪽에서 가장 가까운 선행 연구 두 편과의 차이를 가정과 비용으로 나눠 설명한다', true], ['저자가 "최초"라고 썼다', false, '저자의 말일 뿐입니다. 무엇과 어떻게 다른지 보여야 합니다.'], ['유명한 학회에 실렸다', false, '논문 밖의 권위는 이 항목의 근거가 아닙니다.']],
      sol: '근거는 논문 안에서 짚을 수 있어야 합니다. 2점의 조건은 가장 가까운 선행 연구와의 차이를 구체적으로 밝히는 것입니다.' },
    'p6-weak': { q: '심사평의 약점으로 맨 앞에 둘 것은 무엇인가요?', choices: [
      ['시험 데이터가 학습에 섞여 핵심 결과를 믿기 어렵다', true], ['3쪽에 오타가 있다', false, '주장에는 영향이 없습니다. 맨 뒤에 사소한 의견으로 적습니다.'], ['그림 2의 글자가 작다', false, '읽기에는 불편하지만 결론을 바꾸지 않습니다.']],
      sol: '주장에 미치는 영향이 큰 순서로 씁니다. 저자와 다른 심사자가 무엇이 결정적인지 바로 알 수 있습니다.' },
    'p6-1': { q: '총점이 똑같이 14점인 논문 두 편이 있습니다. A는 "근거"가 0점이고, B는 0점이 없습니다. 어떻게 읽어야 하나요?', choices: [
      ['A는 주장이 뒷받침되지 않으므로 더 심각하다', true], ['점수가 같으니 수준이 같다', false, '총점은 어디가 비었는지를 숨깁니다.'], ['A는 다른 항목이 높으니 더 낫다', false, '다른 항목이 좋아도 근거 없는 주장은 받아들일 수 없습니다.']],
      sol: '기준표는 순위를 매기는 도구가 아니라 빈 곳을 찾는 도구입니다. 0점 항목이 무엇인지를 먼저 봅니다.' },
    'p6-2': { q: '심사평의 요약 문단을 쓰는 가장 중요한 이유는 무엇인가요?', choices: [
      ['내가 논문을 제대로 이해했는지 저자와 나 모두 확인할 수 있다', true], ['심사평의 분량을 채울 수 있다', false, '분량은 목적이 아닙니다.'], ['비판을 부드럽게 만든다', false, '부수 효과일 뿐입니다.']],
      sol: '요약이 틀렸다면 뒤의 비판도 다른 논문을 향한 것이 됩니다. 요약은 이해를 검증하는 단계입니다.' },
  });
})();
