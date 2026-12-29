(() => {
  const { hex, INV, nib, rand, votes, encrypt, roundKeys } = Ciphers;
  const P = 27 / 1024;

  /* 키를 추측해 한 단계 되돌리기 */
  {
    const box = lab('lab-peel', '키를 추측해 한 라운드 되돌리기');
    let l1 = 0, l2 = 0;
    const Y = [0xF1B0, 0xFCBE], out = el('div'), res = el('p', { 'aria-live': 'polite' });
    const cell = (v, cls) => el('td', { class: `m ${cls || ''}` }, v);
    function draw() {
      const k = [null, l1, null, l2];
      const row = (name, f, d) => el('tr', {}, el('th', {}, name), [0, 1, 2, 3].map((i) => cell(f(i), d && f(i) !== '0' && f(i) !== '?' ? 'hotc' : '')));
      const back = (y, i) => (k[i] === null ? '?' : hex(INV[nib(y, i) ^ k[i]]));
      const diff = (i) => (k[i] === null ? '0' : hex(INV[nib(Y[0], i) ^ k[i]] ^ INV[nib(Y[1], i) ^ k[i]]));
      out.replaceChildren(el('div', { class: 'scroll' }, el('table', {},
        el('tr', {}, el('th', {}, ''), ['1번 니블', '2번 니블', '3번 니블', '4번 니블'].map((t) => el('th', {}, t))),
        row('암호문 1', (i) => hex(nib(Y[0], i))), row('암호문 2', (i) => hex(nib(Y[1], i))), row('추측한 키', (i) => (k[i] === null ? '모름' : hex(k[i]))),
        row('되돌린 값 1', (i) => back(Y[0], i)), row('되돌린 값 2', (i) => back(Y[1], i)), row('중간 차분', diff, true))));
      const d = [0, 1, 2, 3].map(diff).join('');
      res.innerHTML = d === '0606' ? `중간 차분이 <b class="mono okc">0606</b>입니다. (L1, L2) = (${hex(l1)}, ${hex(l2)})은 이 쌍에서 후보로 남습니다. 후보는 하나가 아니니 더 찾아보세요.` : `중간 차분이 <b class="mono">${d}</b>이므로 (L1, L2) = (${hex(l1)}, ${hex(l2)})은 이 쌍을 설명하지 못합니다.`;
    }
    box.append(el('p', { class: 'hint' }, 'L1과 L2를 바꿔 중간 차분이 0606이 되는 값을 찾아보세요. 1번, 3번 니블은 키를 몰라도 차분이 0입니다.'),
      el('div', { class: 'row' }, hexSelect('L1', 16, 0, (v) => { l1 = v; draw(); }).node, hexSelect('L2', 16, 0, (v) => { l2 = v; draw(); }).node), out, res);
    draw();
  }

  /* 쌍을 더해 가며 투표 */
  {
    const box = lab('lab-vote', '암호문 쌍을 더해 가며 투표하기');
    const keys = roundKeys(0x3A94D63F), START = [[0xF1B0, 0xFCBE]];
    let pairs = [...START];
    const list = el('div'), charts = el('div', { class: 'cols' }), msg = el('p', { class: 'q-msg no', role: 'status' });
    const i1 = el('input', { type: 'text', size: 6, maxlength: 6, 'aria-label': '암호문 1', placeholder: 'F069' }), i2 = el('input', { type: 'text', size: 6, maxlength: 6, 'aria-label': '암호문 2', placeholder: 'F36A' });
    function draw() {
      const c1 = new Array(16).fill(0), c2 = new Array(16).fill(0);
      const rows = pairs.map(([a, b]) => {
        const ok = Ciphers.passesFilter(a, b), v1 = ok ? votes(nib(a, 1), nib(b, 1)) : [], v2 = ok ? votes(nib(a, 3), nib(b, 3)) : [];
        if (v1.length && v2.length) { v1.forEach((k) => c1[k]++); v2.forEach((k) => c2[k]++); }
        const show = (v) => (ok ? v.map((k) => hex(k)).join(', ') || '없음' : '버림');
        return el('tr', {}, el('td', { class: 'm' }, `${hex(a, 4)}, ${hex(b, 4)}`), el('td', { class: 'm' }, show(v1)), el('td', { class: 'm' }, show(v2)));
      });
      list.replaceChildren(el('div', { class: 'scroll' }, el('table', {}, el('tr', {}, ['암호문 쌍', '가능한 L1', '가능한 L2'].map((t) => el('th', {}, t))), rows)));
      const chart = (name, c) => { const m = Math.max(...c, 1); return el('div', {}, el('b', {}, `${name} 득표`), bars(c.map((v, k) => [hex(k), v, v === m]), m, (v) => `${v}표`)); };
      charts.replaceChildren(chart('L1', c1), chart('L2', c2));
    }
    const add = (a, b) => { pairs.push([a, b]); msg.textContent = ''; draw(); };
    box.append(el('form', { class: 'row', onsubmit: (e) => {
      e.preventDefault();
      const a = Answer.hex.read(i1.value), b = Answer.hex.read(i2.value);
      if (a === null || b === null || a > 0xFFFF || b > 0xFFFF) { msg.textContent = '16진수 네 자리로 적어 주세요. 예: F069, F36A'; return; }
      add(a, b); i1.value = i2.value = '';
    } }, i1, i2, el('button', { type: 'submit' }, '이 쌍 추가')),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'ghost', onclick: () => add(0xF069, 0xF36A) }, 'F069, F36A 추가'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { for (;;) { const x = rand(65536), a = encrypt(x, keys), b = encrypt(x ^ 0x0B00, keys); if (Ciphers.passesFilter(a, b)) return add(a, b); } } }, '필터를 통과한 새 쌍 뽑기'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { pairs = [...START]; draw(); } }, '처음부터')), msg, list, charts);
    draw();
  }

  /* 1 - (1-p)^N */
  {
    const box = lab('lab-prob', '평문 쌍의 수와 옳은 쌍이 나올 확률');
    const f = (n) => 1 - (1 - P) ** n, MAX = 200, W = 640, H = 230, X = (n) => 46 + n / MAX * (W - 66), Y = (v) => H - 34 - v * (H - 54);
    const out = el('output', {}), stats = el('div', { class: 'stats', 'aria-live': 'polite' }), plot = el('div', { class: 'scroll' });
    const range = el('input', { type: 'range', min: 1, max: MAX, value: 38, 'aria-label': '평문 쌍 수', oninput: () => draw() });
    function draw() {
      const n = Number(range.value);
      out.textContent = `${n}쌍`;
      stats.replaceChildren(...[['1/p의 배수', (n * P).toFixed(2)], ['옳은 쌍의 기대값', `${(n * P).toFixed(2)}개`], ['하나도 없을 확률', pct(1 - f(n))], ['1개 이상일 확률', pct(f(n))]].map(([a, b]) => el('div', {}, el('span', {}, a), el('b', { class: 'big' }, b))));
      const txt = (x, y, s, a = 'middle') => svg('text', { x, y, 'text-anchor': a, fill: 'var(--dim)', 'font-size': 14 }, s);
      plot.replaceChildren(svg('svg', { viewBox: `0 0 ${W} ${H}`, style: 'width:100%;min-width:420px;display:block', role: 'img', 'aria-label': '평문 쌍 수에 따른 확률 곡선' },
        [0, 0.5, 1].map((v) => [svg('path', { d: `M${X(0)} ${Y(v)}H${X(MAX)}`, stroke: 'var(--line)' }), txt(X(0) - 8, Y(v) + 5, `${v * 100}%`, 'end')]).flat(),
        [38, 76, 114].map((v, i) => [svg('path', { d: `M${X(v)} ${Y(0)}V${Y(1)}`, stroke: 'var(--line)', 'stroke-dasharray': '3 4' }), txt(X(v), H - 12, `${i + 1}/p`)]).flat(), txt(X(MAX), H - 12, '200쌍', 'end'),
        svg('path', { d: `M${Array.from({ length: MAX + 1 }, (_, i) => `${X(i).toFixed(1)} ${Y(f(i)).toFixed(1)}`).join('L')}`, fill: 'none', stroke: 'var(--key)', 'stroke-width': 2.5 }),
        svg('circle', { cx: X(n), cy: Y(f(n)), r: 6, fill: 'var(--hot-fill)', stroke: 'var(--panel)', 'stroke-width': 2 })));
    }
    box.append(el('div', { class: 'slider' }, '평문 쌍 N', range, out), stats, plot);
    draw();
  }

  /* SNR 계산기 */
  {
    const box = lab('lab-snr', 'SNR 계산해 보기');
    const v = { x: 5.25, A: 4.1, B: 0.065, k: 8 }, res = el('div', { class: 'result', 'aria-live': 'polite' });
    const slider = (key, name, min, max, step, fmt) => { const o = el('output', {}, fmt(v[key])); return el('div', { class: 'slider' }, name, el('input', { type: 'range', min, max, step, value: v[key], 'aria-label': name, oninput: (e) => { v[key] = Number(e.target.value); o.textContent = fmt(v[key]); draw(); } }), o); };
    function draw() {
      const s = 2 ** (-v.x + v.k) / (v.A * v.B);
      res.innerHTML = `<span class="big">SNR ≈ ${s >= 100 ? Math.round(s) : s.toFixed(1)}</span><br>${s <= 1 ? '1 이하입니다. 이 방법으로는 정답을 구별할 수 없습니다.' : s <= 2 ? `1과 2 사이입니다. 약 30/p = ${Math.round(30 * 2 ** v.x).toLocaleString()}쌍이 필요합니다.` : `어림 규칙으로 약 3/p = ${Math.round(3 * 2 ** v.x).toLocaleString()}쌍입니다.${s < 8 ? ' 2에 가까울수록 더 필요합니다.' : ''}`}`;
    }
    box.append(slider('x', '경로 확률 p', 1, 16, 0.25, (x) => `2^-${x}`), slider('A', '투표하는 후보 수 A', 0.5, 16, 0.1, (x) => x.toFixed(1)), slider('B', '필터 통과 비율 B', 0.005, 1, 0.005, (x) => x.toFixed(3)), slider('k', '추측하는 비트 k', 1, 16, 1, String), res);
    draw();
  }

  /* 공격 실행 */
  {
    const box = lab('lab-attack', '키 복구 공격 실행하기');
    let keys = roundKeys(0x3A94D63F), shown = false, last = null;
    const n = el('input', { type: 'range', min: 10, max: 400, step: 2, value: 200, 'aria-label': '평문 쌍 수', oninput: () => { o.textContent = `${n.value}쌍`; } }), o = el('output', {}, '200쌍');
    const map = el('div', { class: 'scroll' }), side = el('div', { 'aria-live': 'polite' }), rate = el('p', { role: 'status' });
    const answer = (k) => nib(k[4], 1) << 4 | nib(k[4], 3);
    function draw() {
      const ans = answer(keys), cnt = last ? last.count : new Uint16Array(256), m = Math.max(...cnt, 1);
      map.replaceChildren(el('table', { class: 'grid', 'aria-label': 'L1과 L2 후보의 득표' }, el('tr', {}, el('th', {}, 'L1\\L2'), Array.from({ length: 16 }, (_, j) => el('th', {}, hex(j)))),
        Array.from({ length: 16 }, (_, i) => el('tr', {}, el('th', {}, hex(i)), Array.from({ length: 16 }, (_, j) => { const c = cnt[i << 4 | j]; return el('td', { class: `${c ? '' : 'zero'}${shown && (i << 4 | j) === ans ? ' ans' : ''}`, style: c ? `background:color-mix(in srgb, var(--hot-fill) ${10 + 75 * c / m}%, var(--panel))` : null }, String(c)); })))));
      if (!last) { side.replaceChildren(el('p', {}, '실행하면 후보별 득표가 여기에 나옵니다.')); return; }
      const top = [...cnt].map((c, k) => [c, k]).sort((a, b) => b[0] - a[0]).slice(0, 5);
      side.replaceChildren(el('p', {}, `평문 쌍 ${last.n}개 중 ${last.passed}개가 필터를 통과했습니다.`), el('b', {}, '상위 5개 후보'),
        bars(top.map(([c, k], i) => [`${hex(k >> 4)}, ${hex(k & 15)}`, c, shown ? k === ans : i === 0]), m, (v) => `${v}표`),
        shown ? el('p', {}, `정답은 L1 = ${hex(ans >> 4)}, L2 = ${hex(ans & 15)}입니다. ${cnt[ans] === m && top[1][0] < m ? '정답이 단독 1등입니다.' : '이번에는 정답이 단독 1등이 아닙니다.'}`) : '');
    }
    const run = () => { shown = false; last = { ...Ciphers.attack(keys, Number(n.value)), n: n.value }; draw(); };
    box.append(el('div', { class: 'slider' }, '평문 쌍', n, o), el('div', { class: 'row' }, el('button', { type: 'button', onclick: run }, '공격 실행'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { shown = true; draw(); } }, '정답 보기'),
      el('button', { type: 'button', class: 'ghost', onclick: () => { keys = roundKeys(rand(2 ** 32)); last = null; shown = false; draw(); } }, '새 키 뽑기'),
      el('button', { type: 'button', class: 'ghost', onclick: () => {
        let win = 0, five = 0;
        for (let t = 0; t < 300; t++) { const k = roundKeys(rand(2 ** 32)), a = answer(k), { count } = Ciphers.attack(k, Number(n.value)); const better = count.filter((c, i) => i !== a && c >= count[a]).length, above = count.filter((c) => c > count[a]).length; if (!better) win++; if (above < 5) five++; }
        rate.innerHTML = `${n.value}쌍으로 무작위 키 300개를 공격한 결과: 단독 1등 <b>${pct(win / 300, 0)}</b>, 5위 안 <b>${pct(five / 300, 0)}</b>`;
      } }, '300번 반복해 성공률 재기')), map, el('div', { style: 'margin-top:14px' }, side), rate);
    draw();
  }

  const KNOWN = [[0x0000, 0x9278], [0x1234, 0xDCBC], [0xBEEF, 0xBB50]];
  mountQuizzes({
    'l2-filter': { q: '다음 중 필터를 통과하는 암호문 차분은 무엇인가요?', choices: [['0D0E', true], ['1D0E', false, '1번 니블의 차분이 1이므로 버립니다.'], ['0D2E', false, '3번 니블의 차분이 2이므로 버립니다.'], ['D0E0', false, '1번과 3번 니블의 차분이 0이어야 하는데 반대입니다.']], sol: [
      '0D0E',
      '경로를 따른 쌍은 4라운드 S-box 직전의 차분이 0606입니다. 1번과 3번 니블은 차분이 0입니다.',
      '차분이 0이면 두 값이 같습니다. 같은 값은 S-box를 지나고 같은 키를 더해도 같습니다. 그래서 암호문에서도 1번과 3번 니블의 차분은 0입니다.',
      '2번과 4번 니블은 차분 6이 S-box를 지나 다른 값으로 바뀝니다. 무엇이 될지 모르므로 조건을 걸지 않습니다.',
      '그래서 보기에서 첫 번째와 세 번째 자리가 모두 0인 것을 찾으면 됩니다. 0D0E뿐입니다.',
    ] },
    'l2-1': { q: '경로 확률이 1/50일 때, 옳은 쌍을 평균 4개 얻으려면 평문 쌍이 몇 개 필요한가요?', type: 'num', answer: 200, near: [[50, '평균 1개를 얻는 데 필요한 수입니다.'], [400, '평문의 수가 아니라 쌍의 수를 묻습니다.'], [12.5, 'N × p = 4가 되어야 합니다.']], hint: '기대값은 N × p입니다.', sol: [
      '200',
      '쌍 하나가 옳은 쌍일 확률은 1/50입니다. 50쌍을 넣으면 평균 1개가 나온다는 뜻입니다.',
      '평균 4개를 원하므로 네 배가 필요합니다. 50 × 4 = 200쌍입니다.',
      '식으로 쓰면 기대값 N × p = 4입니다. N × 1/50 = 4의 양쪽에 50을 곱하면 N = 200입니다.',
      '쌍 하나에 평문이 두 개 들어가므로, 평문 수로 세면 400개입니다. 문제는 쌍의 수를 물었습니다.',
    ] },
    'l2-2': { q: '2번 니블의 암호문 값이 7과 9인 쌍은 L1 = 6에 투표하나요?', choices: [['투표한다', true], ['투표하지 않는다', false, '7 ⊕ 6과 9 ⊕ 6을 각각 S⁻¹에 넣고 차분을 구해 보세요.']], sol: [
      '투표한다',
      'L1이 투표를 받으려면, 그 키로 되돌린 S-box 입력 차분이 경로가 말하는 값 6이어야 합니다.',
      '암호문에서 키를 벗깁니다. 암호문은 마지막에 키를 XOR한 값이므로, 같은 키를 한 번 더 XOR하면 지워집니다. 7 ⊕ 6 = 1, 9 ⊕ 6 = F입니다.',
      'S-box를 거꾸로 지납니다. S(3) = 1이므로 S⁻¹(1) = 3이고, S(5) = F이므로 S⁻¹(F) = 5입니다.',
      '두 값의 차분을 구합니다. 3 ⊕ 5 = 0011 ⊕ 0101 = 0110 = 6입니다. 찾던 값과 같으므로 L1 = 6에 한 표를 줍니다.',
    ] },
    'l2-3': { q: '이 경로로는 K5의 1번과 3번 니블을 알아낼 수 없습니다. 왜 그런가요?', choices: [
      ['어떤 키로 되돌려도 차분이 0이라 모든 후보가 똑같이 표를 받는다', true], ['그 니블에는 K5가 더해지지 않는다', false, 'K5는 16비트 전체에 더해집니다.'],
      ['필터를 통과한 쌍이 너무 적다', false, '쌍을 아무리 늘려도 구별되지 않습니다.'], ['S-box의 역함수를 계산할 수 없다', false, '네 S-box는 모두 같고 역함수가 있습니다.']],
      sol: [
      '모든 후보가 똑같이 표를 받아 구별되지 않는다',
      '필터를 통과한 쌍은 1번과 3번 니블에서 두 암호문의 값이 같습니다. 예를 들어 둘 다 F라고 합시다.',
      '후보 키 k로 되돌리면 두 값은 S⁻¹(F ⊕ k)와 S⁻¹(F ⊕ k)입니다. 같은 식이므로 k가 무엇이든 차분은 0입니다.',
      '이 자리에서 경로가 기대하는 차분도 0입니다. 그래서 후보 16개가 모두 조건을 만족하고, 모두 같은 표를 받습니다.',
      '표가 모두 같으면 1등이 없으니 키를 고를 수 없습니다. 1번이나 3번 니블의 키를 찾으려면 그 자리의 차분이 0이 아닌 다른 경로를 써야 합니다.',
    ] },
    'l2-snr': { q: 'p = 1/64, A = 4, B = 1/16, k = 8이면 SNR은 얼마인가요?', type: 'num', answer: 16, near: [[1 / 16, '분자와 분모가 뒤집혔습니다.'], [1024, '분자의 p를 빠뜨렸습니다.']], hint: '분모 A × B × 2^(−k)부터 계산하면 1/4 ÷ 256입니다.', sol: [
      '16',
      'SNR은 맞는 키의 평균 득표를 틀린 키의 평균 득표로 나눈 값입니다. 식은 p ÷ (A × B × 2⁻ᵏ)입니다.',
      '분모부터 계산합니다. A × B = 4 × 1/16 = 1/4입니다.',
      '2⁻ᵏ을 곱한다는 것은 2ᵏ으로 나눈다는 뜻입니다. 2⁸ = 256이므로 1/4 ÷ 256 = 1/1024입니다.',
      'p를 분모로 나눕니다. 1/64 ÷ 1/1024 = 1/64 × 1024 = 16입니다.',
      '맞는 키가 틀린 키보다 평균 16배 많은 표를 받는다는 뜻입니다. 2보다 훨씬 크므로 정답이 잘 드러납니다.',
    ] },
    'l2-code': { q: '완성한 코드의 [1]에서 평문 쌍 200개 중 필터를 통과한 쌍은 몇 개인가요?', type: 'num', answer: 9, near: [[200, '모든 쌍이 통과했다면 필터가 동작하지 않는 것입니다.']], hint: '암호문 차분의 1번, 3번 니블만 보려면 F0F0과 AND합니다.', sol: [
      '9',
      '필터는 암호문 차분의 1번, 3번 니블이 모두 0인 쌍만 남깁니다.',
      '코드에서는 차분을 F0F0과 AND합니다. F = 1111인 자리는 비트가 그대로 남고 0인 자리는 지워지므로, 1번과 3번 니블만 볼 수 있습니다. 결과가 0이면 통과입니다.',
      '평문 쌍 200개로 실행하면 9개가 통과합니다. 본문에서 잰 평균 비율이 0.065라 평균 13쌍 정도를 예상하지만, 키와 평문에 따라 이만큼은 달라집니다.',
      '이 9쌍으로 투표하면 L1 = 6, L2 = F가 4표로 1등이 됩니다.',
    ] },
    'l2-master': { q: `나머지 키 24비트를 찾아 마스터키 32비트를 완성해 보세요. L1 = 6, L2 = F는 이미 안다고 합니다. C++처럼 빠른 언어를 권합니다.<table><tr><th>평문</th><th>암호문</th></tr>${KNOWN.map(([x, y]) => `<tr><td class="m">${hex(x, 4)}</td><td class="m">${hex(y, 4)}</td></tr>`).join('')}</table>`,
      type: 'hex', check: (v) => {
        if (v > 0xFFFFFFFF) return '32비트를 넘습니다. 16진수 여덟 자리로 적어 주세요.';
        const ok = KNOWN.filter(([x, y]) => encrypt(x, roundKeys(v)) === y).length;
        return ok === 3 || `이 키로 암호화하면 세 쌍 중 ${ok}쌍만 맞습니다.`;
      }, hint: 'K5는 마스터키의 17~32번째 비트입니다. 따라서 L1은 21~24번째, L2는 29~32번째 비트입니다. 나머지 2²⁴개를 모두 시험하면 됩니다.',
      sol: [
      '3A94D63F',
      'K5는 마스터키의 17~32번째 비트입니다. 16진수 여덟 자리로 보면 뒤쪽 네 자리입니다.',
      'K5의 2번 니블이 L1 = 6, 4번 니블이 L2 = F입니다. 그래서 마스터키는 ????&nbsp;?6?F 꼴입니다. 물음표가 여섯 자리이므로 6 × 4 = 24비트를 모릅니다.',
      '물음표에 모든 값을 넣어 봅니다. 2²⁴ = 약 1,678만 가지입니다. 후보마다 첫 평문 0000을 암호화해 9278이 나오는지 봅니다.',
      '틀린 키도 우연히 맞을 수 있습니다. 암호문이 16비트라 우연히 같을 확률이 1/2¹⁶이므로, 평균 2²⁴ ÷ 2¹⁶ = 2⁸ = 256개가 살아남습니다.',
      '살아남은 키로 두 번째 평문을 확인하면 우연히 맞는 키가 평균 256 ÷ 65536 ≈ 0.004개로 줄고, 세 번째까지 확인하면 정답만 남습니다. 세 쌍을 모두 만족하는 키는 3A94D63F 하나입니다.',
    ] },
  });

  mountDrill($('#drill'), 'l2', {
    '투표할 후보 찾기': () => {
      let a, b, v; do { a = rand(16); b = rand(16); v = votes(a, b); } while (a === b || !v.length || v.length > 4);
      const s = v.map((k) => hex(k)).join(', ');
      return { q: `한 니블의 암호문 값이 <b class="mono">${hex(a)}</b>와 <b class="mono">${hex(b)}</b>입니다. 중간 차분 6을 만드는 키를 모두 적으세요. <span class="hint">S⁻¹: ${INV.map((x, i) => `${hex(i)}→${hex(x)}`).join(' ')}</span>`, type: 'set', answer: s, sol: `후보는 ${s}입니다. 예를 들어 키 ${hex(v[0])}이면 S⁻¹(${hex(a ^ v[0])}) ⊕ S⁻¹(${hex(b ^ v[0])}) = ${hex(INV[a ^ v[0]])} ⊕ ${hex(INV[b ^ v[0]])} = 6입니다.` };
    },
    '기대값': () => { const d = [20, 25, 40, 50, 64, 100, 128][rand(7)], c = 2 + rand(7); return { q: `경로 확률이 1/${d}일 때 옳은 쌍을 평균 ${c}개 얻으려면 평문 쌍이 몇 개 필요한가요?`, type: 'num', answer: d * c, sol: `N = ${c} × ${d} = ${d * c}쌍` }; },
  });
})();
