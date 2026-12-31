(() => {
  const { rand, hex, makeDdt, DES_DDT } = Ciphers;
  const up = (n) => String(n).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const p2 = (n) => `2<sup>${String(Number(n.toFixed(1))).replace('-', '−')}</sup>`;
  // 큰 수는 만, 억, 조 단위로 어림한다
  const korean = (v) => {
    const u = [[1e16, '경'], [1e12, '조'], [1e8, '억'], [1e4, '만']].find(([n]) => v >= n);
    if (!u) return Math.round(v).toLocaleString();
    const q = v / u[0];
    return `약 ${q >= 1e4 ? q.toExponential(0) : q >= 10 ? Math.round(q).toLocaleString() : q.toFixed(1)}${u[1]}`;
  };
  const result = () => el('div', { class: 'result', 'aria-live': 'polite' });

  /* 라운드별 확률의 곱 */
  {
    const box = lab('lab-product', '라운드를 늘리며 필요한 쌍 보기');
    let k = 2, r = 10, c = 1;
    const out = el('div', { 'aria-live': 'polite' }), chart = el('div');
    function draw() {
      const e = k * r + Math.log2(c);
      out.replaceChildren(stats([['특성 확률', p2(-k * r), 'hotc'], ['필요한 쌍', p2(e)], ['풀어 쓰면', `${korean(2 ** e)}쌍`]]));
      chart.replaceChildren(bars(Array.from({ length: 8 }, (_, i) => 2 * (i + 1)).map((n) => [`${n}R`, k * n, n === r]), 96, (v) => `2${up(-v)}`));
    }
    box.append(slider('한 라운드의 확률', 1, 6, k, (v) => { k = v; draw(); }, (v) => p2(-v)),
      slider('라운드 수', 1, 16, r, (v) => { r = v; draw(); }, (v) => `${v}라운드`),
      slider('원하는 옳은 쌍', 1, 16, c, (v) => { c = v; draw(); }, (v) => `${v}개`), out,
      el('p', { class: 'hint' }, '막대는 라운드 수에 따른 확률의 지수입니다. 길수록 확률이 작습니다.'), chart);
    draw();
  }

  /* 옳은 쌍의 수가 흩어지는 모양 */
  {
    const box = lab('lab-count', '1/p의 몇 배를 모아야 할까');
    const P = 1 / 256, T = 400;
    let c = 1;
    const info = el('div'), chart = el('div'), res = result();
    function run() {
      const hits = Array.from({ length: T }, () => { let n = 0; for (let i = 0; i < c * 256; i++) if (Math.random() < P) n++; return n; });
      const top = Math.max(...hits), rows = Array.from({ length: top + 1 }, (_, n) => [`${n}개`, hits.filter((h) => h === n).length, n === 0]);
      const zero = rows[0][1];
      info.replaceChildren(stats([['모은 쌍', `${(c * 256).toLocaleString()}쌍`], ['옳은 쌍의 기대값', `${c}개`], ['하나도 없을 확률(계산)', pct((1 - P) ** (c * 256))]]));
      chart.replaceChildren(bars(rows, Math.max(...rows.map((r) => r[1])), (v) => `${v}번`));
      res.innerHTML = `${T}번 실험해 옳은 쌍이 하나도 없던 경우는 <b>${zero}번(${pct(zero / T)})</b>입니다.`;
    }
    box.append(el('p', { class: 'hint' }, `p = 1/256으로 두고, 쌍을 모으는 실험을 ${T}번 되풀이합니다. 막대는 옳은 쌍이 그 개수만큼 나온 횟수입니다.`),
      slider('모으는 양', 1, 8, c, (v) => { c = v; run(); }, (v) => `${v} × 1/p`), info, chart, el('div', { style: 'height:12px' }), res,
      el('div', { class: 'row' }, button('다시 실험', run)));
    run();
  }

  /* 쉬는 라운드와 활성 라운드 */
  {
    const box = lab('lab-idle', '반복 특성 이어 붙이기');
    let n = 8, first = 0, k = 8;
    const strip = el('div', { class: 'rounds' }), res = result();
    function draw() {
      const active = Array.from({ length: n }, (_, i) => (i + first) % 2 === 1), count = active.filter(Boolean).length;
      let e = 0;
      strip.replaceChildren(...active.map((a, i) => { if (a) e -= k; return el('div', { class: a ? 'on' : '' }, el('small', {}, `${i + 1}R`), el('b', {}, a ? '활성' : '쉼'), el('span', { class: 'mono', html: e ? p2(e) : '1' })); }));
      const all = p2(-k * n);
      res.innerHTML = `활성 라운드 <b>${count}개</b>, 특성 확률 <b>${count ? p2(-k * count) : '1'}</b>. 모든 라운드가 활성이었다면 ${all}입니다.`;
    }
    box.append(el('div', { class: 'row' }, chips(['쉬는 라운드로 시작', '활성 라운드로 시작'], 0, (i) => { first = i; draw(); }).node),
      slider('라운드 수', 1, 16, n, (v) => { n = v; draw(); }, (v) => `${v}라운드`),
      slider('활성 라운드의 확률 p', 2, 12, k, (v) => { k = v; draw(); }, (v) => p2(-v)),
      el('p', { class: 'hint' }, '칸 아래의 값은 그 라운드까지의 확률입니다. 라운드 수를 홀수로 두고 시작을 바꿔 보세요.'), strip, res);
    draw();
  }

  /* 바깥 라운드 */
  {
    const box = lab('lab-outer', '바깥 라운드 수에 따른 확률');
    let n = 16, out = 1;
    const K = 8, strip = el('div', { class: 'rounds' }), info = el('div', { 'aria-live': 'polite' });
    const act = (o) => Math.floor((n - o) / 2);
    function draw() {
      const len = n - out;
      strip.replaceChildren(...Array.from({ length: n }, (_, i) => { const o = i >= len, a = i % 2 === 1; return el('div', { class: o ? 'out' : a ? 'on' : '' }, el('small', {}, `${i + 1}R`), el('b', {}, o ? '바깥' : a ? '활성' : '쉼')); }));
      info.replaceChildren(stats([['특성 길이', `${len}라운드`], ['특성 확률', p2(-K * act(out)), 'hotc'], ['바깥 라운드가 없을 때보다', act(0) === act(out) ? '같음' : `${(2 ** (K * (act(0) - act(out)))).toLocaleString()}배`]]));
    }
    box.append(slider('암호의 라운드 수', 6, 16, n, (v) => { n = v; draw(); }, (v) => `${v}라운드`),
      slider('바깥 라운드 수', 0, 4, out, (v) => { out = v; draw(); }, (v) => `${v}개`),
      el('p', { class: 'hint', html: `쉬는 라운드로 시작하는 반복 특성이고, 활성 라운드의 확률은 ${p2(-K)}로 두었습니다. 쉬는 라운드를 빼면 확률이 그대로이고, 활성 라운드를 빼면 ${2 ** K}배가 됩니다.` }), strip, info);
    draw();
  }

  /* 라운드별 데이터 */
  const DATA = [[4, 4], [6, 8], [8, 14], [10, 24], [12, 31], [14, 39], [16, 47]];
  {
    const box = lab('lab-data', '라운드를 골라 데이터 양 비교하기');
    const chart = el('div'), info = el('div', { 'aria-live': 'polite' });
    const size = (e) => { const b = 2 ** (e + 4), i = Math.floor(Math.log2(b) / 10); return `${(b / 2 ** (10 * i)).toLocaleString()} ${['바이트', 'KB', 'MB', 'GB', 'TB', 'PB'][i]}`; };
    function draw(i) {
      const [, e] = DATA[i];
      chart.replaceChildren(bars(DATA.map(([n, v], j) => [`${n}R`, v, i === j]), 56, (v) => `2${up(v)}`));
      info.replaceChildren(stats([['선택 평문', `${korean(2 ** e)}개`, 'hotc'], ['두 라운드 적을 때보다', i ? `${(2 ** (e - DATA[i - 1][1])).toLocaleString()}배` : '-'], ['평문과 암호문 저장 크기', size(e)]]));
    }
    box.append(chips(DATA.map(([n]) => `${n}라운드`), 6, draw).node, info, chart, el('p', { class: 'hint' }, '저장 크기는 평문 8바이트와 암호문 8바이트를 모두 저장한다고 보고 계산했습니다.'));
    draw(6);
  }

  /* 무작위 평문에서 저절로 생기는 쌍 */
  {
    const box = lab('lab-birthday', '무작위 평문에서 원하는 차분 찾기');
    let n = 512, d = 0x0B00;
    const info = el('div'), res = result();
    const count = (m) => {
      const seen = new Set(); let c = 0;
      while (seen.size < m) { const x = rand(65536); if (seen.has(x)) continue; if (seen.has(x ^ d)) c++; seen.add(x); }
      return c;
    };
    const calc = () => { const all = n * (n - 1) / 2; info.replaceChildren(stats([['평문', `${n.toLocaleString()}개`], ['만들 수 있는 쌍', `${all.toLocaleString()}개`], ['차분이 맞는 쌍의 기대값', `${(all / 65535).toFixed(2)}개`]])); };
    const one = () => { calc(); res.innerHTML = `이번에 뽑은 평문에는 차분이 <span class="mono">${hex(d, 4)}</span>인 쌍이 <b>${count(n)}개</b> 있습니다.`; };
    box.append(slider('평문 수', 1, 16, n / 128, (v) => { n = v * 128; one(); }, (v) => `${v * 128}개`),
      bitField('원하는 차분', 16, d, (v) => { d = v; if (!d) { calc(); res.textContent = '차분 0은 같은 평문이라는 뜻입니다. 한 비트 이상 켜 보세요.'; } else one(); }).node, info, res,
      el('div', { class: 'row' }, button('새로 뽑기', () => d && one()), button('200번 뽑아 평균 내기', () => {
        if (!d) return;
        let s = 0; for (let i = 0; i < 200; i++) s += count(n);
        res.innerHTML = `200번의 평균은 <b>${(s / 200).toFixed(2)}개</b>입니다.`;
      }, true)));
    one();
  }

  /* 64비트 블록으로 환산 */
  {
    const box = lab('lab-known', '필요한 쌍을 알려진 평문 수로 바꾸기');
    const info = el('div', { 'aria-live': 'polite' });
    const draw = (k) => info.replaceChildren(stats([['고를 수 있을 때', p2(k + 1)], ['고를 수 없을 때', p2(32 + (k + 1) / 2), 'hotc'], ['차이', `${p2(32 - (k + 1) / 2)}배`]]));
    box.append(slider('필요한 쌍 m', 0, 46, 3, draw, (v) => p2(v)), info,
      el('p', { class: 'hint' }, '고를 수 있으면 쌍마다 평문 두 개를 쓴다고 보았습니다. 필요한 쌍이 많을수록 두 경우의 차이가 줄어듭니다.'));
    draw(3);
  }

  /* 부품을 바꾼 DES */
  {
    const box = lab('lab-design', '부품을 바꾼 16라운드 DES');
    const LIST = [['원래 DES', 47], ['S-box 순서 바꿈', 38], ['확장 E 없앰', 26], ['S-box를 무작위로', 21], ['치환 P 없앰', 19]];
    const chart = el('div'), res = result();
    function draw(i) {
      const [name, e] = LIST[i];
      chart.replaceChildren(bars(LIST.map(([m, v], j) => [m, v, i === j]), 56, (v) => `2${up(v)}`));
      chart.firstChild.style.setProperty('--name', '8.5em');
      res.innerHTML = i ? `${name}: 선택 평문 <b>${p2(e)}개(${korean(2 ** e)}개)</b>. 원래 DES의 ${p2(47 - e)}분의 1입니다.` : `원래 DES: 선택 평문 <b>${p2(e)}개</b>. 아래 네 변형과 비교해 보세요.`;
    }
    box.append(chips(LIST.map((l) => l[0]), 0, draw).node, chart, el('div', { style: 'height:12px' }), res);
    draw(0);
  }

  /* DES의 S-box와 무작위 S-box */
  {
    const box = lab('lab-sbox', 'DES의 S-box와 무작위 S-box 비교');
    const out = el('div', { class: 'scroll' }), res = result();
    let ddts, des = true;
    function draw() {
      const rows = [4, 8, 12], most = (t) => Math.max(...t.slice(1).flat());
      out.replaceChildren(el('table', {}, el('tr', {}, el('th', {}, ''), ddts.map((_, i) => el('th', {}, `S${i + 1}`))),
        rows.map((d) => el('tr', {}, el('td', { style: 'white-space:nowrap' }, `${hex(d, 2)} → 0`), ddts.map((t) => el('td', { class: `m ${t[d][0] ? 'hotc' : ''}` }, String(t[d][0]))))),
        el('tr', {}, el('td', {}, 'DDT 최댓값'), ddts.map((t) => el('td', { class: 'm' }, String(most(t)))))));
      const open = ddts.filter((t) => rows.some((d) => t[d][0])).length, top = Math.max(...ddts.flatMap((t) => rows.map((d) => t[d][0])));
      res.innerHTML = des ? '세 입력 차분에서 출력 차분 0이 <b>한 번도 나오지 않습니다.</b> DDT 최댓값은 모두 16입니다.'
        : `S-box ${ddts.length}개 중 <b>${open}개</b>에서 출력 차분 0이 나옵니다. 가장 높은 확률은 ${top}/64입니다. DDT 최댓값은 DES와 크게 다르지 않습니다.`;
    }
    const random = () => { ddts = Array.from({ length: 8 }, () => makeDdt(Array.from({ length: 64 }, () => rand(16)), 16)); };
    box.append(el('p', { class: 'hint' }, '표의 값은 입력 64개 중 출력 차분이 0이 되는 개수입니다. 무작위 쪽은 누를 때마다 새로 만듭니다.'),
      chips(['DES의 S-box', '무작위 S-box'], 0, (i) => { des = !i; if (des) ddts = DES_DDT; else random(); draw(); }).node, out, res);
    ddts = DES_DDT; draw();
  }

  mountQuizzes({
    'l5-mult': { q: '한 라운드의 확률이 2<sup>−3</sup>인 특성을 8라운드 이어 붙이면 확률은 얼마인가요?', type: 'pow2', answer: -24, near: [[-11, '지수를 더했습니다. 같은 확률을 8번 곱하면 지수는 8배입니다.']], hint: '(2<sup>−3</sup>)<sup>8</sup>을 계산하세요.', sol: [
      '2⁻²⁴',
      '특성을 따르려면 8라운드를 모두 원하는 차분으로 지나야 합니다. 그래서 라운드별 확률을 모두 곱합니다.',
      '2⁻³을 8번 곱하면 지수를 8번 더한 것과 같습니다. −3 × 8 = −24이므로 2⁻²⁴입니다.',
      '크기를 느껴 보면, 2²⁴는 약 1,678만입니다. 옳은 쌍 하나를 얻는 데 평균 1,678만 쌍이 듭니다.',
    ] },
    'l5-idle': { q: '쉬는 라운드로 시작하는 반복 특성이 있습니다. 활성 라운드의 확률이 2<sup>−8</sup>이면 13라운드 특성의 확률은 얼마인가요?', type: 'pow2', answer: -48, near: [[-104, '모든 라운드를 활성으로 셌습니다. 절반은 쉬는 라운드입니다.'], [-56, '활성 라운드를 7개로 셌습니다. 쉬는 라운드로 시작하면 7개인 쪽은 쉬는 라운드입니다.']], hint: '1, 3, 5, …, 13라운드가 쉽니다.', sol: [
      '2⁻⁴⁸',
      '쉬는 라운드와 활성 라운드가 번갈아 나옵니다. 쉬는 라운드로 시작하므로 홀수 번째가 쉬고 짝수 번째가 활성입니다.<table><tr><th></th><th>라운드</th><th>개수</th></tr><tr><td class="m">쉼</td><td class="m">1, 3, 5, 7, 9, 11, 13</td><td class="m">7</td></tr><tr><td class="m">활성</td><td class="m">2, 4, 6, 8, 10, 12</td><td class="m">6</td></tr></table>',
      '쉬는 라운드의 확률은 1이므로 곱해도 값이 변하지 않습니다. 활성 라운드 6개만 곱하면 됩니다.',
      '(2⁻⁸)⁶에서 지수끼리 곱하면 −8 × 6 = −48입니다. 답은 2⁻⁴⁸입니다.',
    ] },
    'l5-outer': { q: '같은 반복 특성(쉬는 라운드로 시작, 활성 라운드의 확률 2<sup>−8</sup>)을 15라운드에서 13라운드로 줄이면 필요한 쌍은 몇 분의 1이 되나요? 분모만 적으세요.', type: 'num', answer: 256, near: [[65536, '활성 라운드는 두 개가 아니라 하나만 줄었습니다.'], [2, '줄어든 활성 라운드의 확률만큼 달라집니다.'], [8, '지수입니다. 2의 8제곱을 계산하세요.']], hint: '활성 라운드가 몇 개에서 몇 개로 줄었는지 세어 보세요.', sol: [
      '256',
      '두 특성의 활성 라운드 수를 셉니다. 쉬는 라운드로 시작하므로 짝수 번째 라운드가 활성입니다.<table><tr><th>특성 길이</th><th>활성 라운드</th><th>확률</th></tr><tr><td class="m">15라운드</td><td class="m">7개 (2, 4, …, 14)</td><td class="m">2⁻⁵⁶</td></tr><tr><td class="m">13라운드</td><td class="m">6개 (2, 4, …, 12)</td><td class="m">2⁻⁴⁸</td></tr></table>',
      '확률이 2⁻⁵⁶에서 2⁻⁴⁸으로 커졌습니다. 몇 배인지는 지수의 차이로 구합니다. −48 − (−56) = 8이므로 2⁸ = 256배입니다.',
      '필요한 쌍은 1/p에 비례합니다. 확률이 256배가 되면 필요한 쌍은 256분의 1이 됩니다. 두 라운드를 줄였지만 하나는 쉬는 라운드라 활성 라운드는 하나만 줄었습니다.',
    ] },
    'l5-data': { q: '12라운드에서 16라운드로 늘리면 필요한 선택 평문은 몇 배가 되나요?', type: 'num', answer: 65536, near: [[16, '지수의 차이입니다. 2의 16제곱을 계산하세요.'], [256, '14라운드까지의 배수이거나 14라운드에서 16라운드까지의 배수입니다.']], hint: '2⁴⁷ ÷ 2³¹을 계산하세요.', sol: [
      '65536',
      '본문의 데이터 양을 찾습니다. 12라운드는 2³¹개, 16라운드는 2⁴⁷개입니다.',
      '몇 배인지는 나눗셈으로 구합니다. 2의 거듭제곱끼리 나누면 지수를 뺍니다. 2⁴⁷ ÷ 2³¹ = 2⁴⁷⁻³¹ = 2¹⁶입니다.',
      '2¹⁶ = 65,536입니다. 라운드는 4개, 약 1.3배 늘었을 뿐인데 데이터는 6만 배가 넘게 늘었습니다.',
    ] },
    'l5-1': { q: '특성 확률이 2<sup>−10</sup>일 때, 옳은 쌍을 평균 5개 얻으려면 평문 쌍이 몇 개 필요한가요?', type: 'num', answer: 5120, near: [[1024, '옳은 쌍을 평균 1개 얻는 양입니다.'], [10240, '평문의 수입니다. 쌍의 수를 구하세요.']], hint: 'N × p = 5를 N에 대해 푸세요.', sol: [
      '5120',
      '확률 2⁻¹⁰은 1/1024입니다. 1,024쌍을 넣으면 옳은 쌍이 평균 1개 나온다는 뜻입니다.',
      '평균 5개를 원하므로 다섯 배가 필요합니다. 5 × 1,024 = 5,120쌍입니다.',
      '식으로는 N × 2⁻¹⁰ = 5입니다. 양쪽에 2¹⁰을 곱하면 N = 5 × 2¹⁰ = 5,120입니다.',
    ] },
    'l5-2': { q: '평문 1,000개로 만들 수 있는 쌍은 몇 개인가요? 순서는 구별하지 않습니다.', type: 'num', answer: 499500, near: [[999000, '같은 쌍을 두 번 셌습니다. 2로 나누세요.'], [500000, 'n²/2로 어림한 값입니다. 정확한 식을 쓰세요.'], [500, '평문 하나는 여러 쌍에 들어갈 수 있습니다.']], hint: 'n(n − 1)/2를 쓰세요.', sol: [
      '499500',
      '첫 번째 평문은 1,000개 중에서, 두 번째 평문은 남은 999개 중에서 고릅니다. 1000 × 999 = 999,000가지입니다.',
      '이렇게 세면 (A, B)와 (B, A)를 따로 셉니다. 같은 쌍이 두 번씩 들어갔으므로 2로 나눕니다.',
      '999,000 ÷ 2 = 499,500쌍입니다. 평문 1,000개로 약 50만 쌍이 생깁니다.',
    ] },
    'l5-3': { q: '64비트 블록 암호에서 특정 차분의 쌍이 8개 필요합니다. 알려진 평문은 약 2<sup>k</sup>개 필요합니다. k는 얼마인가요?', type: 'num', answer: 34, near: [[36, '√16은 2²입니다. 제곱근을 빠뜨렸습니다.'], [33.5, '√(2m)에서 2를 빠뜨렸습니다.'], [67, '필요한 전체 쌍의 지수입니다. 평문 수로 바꾸세요.']], hint: '2³² × √(2 × 8)을 계산하세요.', sol: [
      '34',
      '차분은 약 2⁶⁴가지입니다. 무작위로 고른 쌍 하나가 원하는 차분일 확률은 약 1/2⁶⁴이므로, 그런 쌍 8개를 얻으려면 쌍이 모두 2⁶⁴ × 8개 있어야 합니다.',
      '평문 n개로 만들 수 있는 쌍은 약 n²/2개입니다. n²/2 = 2⁶⁴ × 8로 놓고 양쪽에 2를 곱하면 n² = 2⁶⁴ × 16입니다.',
      '16 = 2⁴이므로 n² = 2⁶⁴ × 2⁴ = 2⁶⁸입니다.',
      '제곱근을 구하면 지수가 절반이 됩니다. n = 2³⁴이므로 k = 34입니다.',
    ] },
    'l5-4': { q: 'DES의 S-box를 무작위로 바꾸면 왜 차분 공격이 쉬워지나요?', choices: [
      ['S-box 하나만 활성이어도 F의 출력 차분이 0이 될 수 있어, 확률이 높은 반복 특성이 생기기 때문', true],
      ['무작위 S-box에서는 라운드 키가 차분에 남기 때문', false, '키는 S-box와 상관없이 XOR에서 사라집니다.'],
      ['무작위 S-box는 선형이 되기 때문', false, '무작위로 고른 S-box가 선형일 가능성은 거의 없습니다.'],
      ['활성 라운드가 없어지기 때문', false, '두 라운드를 잇달아 쉴 수 없으므로 활성 라운드는 늘 있습니다.']], sol: [
      'S-box 하나만 활성이어도 F의 출력 차분이 0이 될 수 있기 때문',
      '반복 특성을 이어 붙이려면 활성 라운드에서 F의 출력 차분이 0이 되어야 합니다. 이 확률이 높을수록 공격이 쉽습니다.',
      '활성 S-box가 하나면 확률을 한 번만 곱합니다. 여러 개면 여러 번 곱해 작아집니다. 공격자는 S-box 하나만 활성인 경우를 원합니다.',
      'S-box 하나만 활성일 때 가능한 입력 차분은 04, 08, 0C입니다. DES의 S-box는 이 세 차분을 출력 차분 0으로 보내지 않으므로, 공격자는 여러 S-box를 활성으로 만들 수밖에 없습니다.',
      '무작위 S-box에는 이런 보장이 없습니다. 하나만 활성인 길이 생기면 활성 라운드의 확률이 높아지고, 그 이득이 라운드마다 곱해져 필요한 데이터가 크게 줄어듭니다.',
    ] },
  });

  mountDrill($('#drill'), 'l5', {
    '특성 확률': () => { const n = 4 + rand(13), k = 2 + rand(8), s = rand(2), a = s ? Math.ceil(n / 2) : Math.floor(n / 2); return { q: `${s ? '활성' : '쉬는'} 라운드로 시작하는 ${n}라운드 반복 특성입니다. 활성 라운드의 확률이 ${p2(-k)}이면 특성 확률은?`, type: 'pow2', answer: -k * a, sol: `활성 라운드가 ${a}개이므로 −${k} × ${a} = −${k * a}, 답은 ${p2(-k * a)}입니다.` }; },
    '필요한 쌍': () => { const k = 4 + rand(9), c = 2 + rand(7); return { q: `특성 확률이 1/${(2 ** k).toLocaleString()}입니다. 옳은 쌍을 평균 ${c}개 얻으려면 몇 쌍이 필요한가요?`, type: 'num', answer: c * 2 ** k, sol: `${c} × ${(2 ** k).toLocaleString()} = ${(c * 2 ** k).toLocaleString()}쌍입니다.` }; },
    '평문으로 만드는 쌍': () => { const n = 10 * (2 + rand(19)); return { q: `평문 ${n}개로 만들 수 있는 쌍은 몇 개인가요?`, type: 'num', answer: n * (n - 1) / 2, sol: `${n} × ${n - 1} / 2 = ${(n * (n - 1) / 2).toLocaleString()}쌍입니다.` }; },
    '알려진 평문': () => { const j = rand(10), m = 2 ** (2 * j + 1); return { q: `64비트 블록에서 특정 차분의 쌍이 ${m.toLocaleString()}개 필요합니다. 알려진 평문이 약 2<sup>k</sup>개일 때 k는?`, type: 'num', answer: 33 + j, sol: `2 × ${m.toLocaleString()} = 2${up(2 * j + 2)}이고 제곱근은 2${up(j + 1)}입니다. 32 + ${j + 1} = ${33 + j}입니다.` }; },
  });
})();
