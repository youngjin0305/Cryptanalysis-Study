(() => {
  const { hex, rand, xtime, mixColumn, shiftRows } = Ciphers;
  const LEAST = [1, 5, 9, 25, 26, 30, 34, 50];
  const byteInput = (label, value, onchange) => {
    const i = el('input', { type: 'text', size: 3, maxlength: 2, value: hex(value, 2), 'aria-label': label, oninput: () => { const v = Answer.hex.read(i.value); i.toggleAttribute('aria-invalid', v === null); if (v !== null) onchange(v); } });
    return { node: i, set: (v) => { i.value = hex(v, 2); } };
  };

  /* 경로 확률의 한계 */
  {
    const box = lab('lab-bound', '활성 S-box 수와 확률의 한계');
    const v = { r: 4, q: 6 }, res = el('div', { 'aria-live': 'polite' });
    const slider = (key, name, min, max, fmt) => { const o = el('output', {}, fmt(v[key])); return el('div', { class: 'slider' }, name, el('input', { type: 'range', min, max, value: v[key], 'aria-label': name, oninput: (e) => { v[key] = Number(e.target.value); o.textContent = fmt(v[key]); draw(); } }), o); };
    function draw() {
      const n = LEAST[v.r - 1], e = n * v.q;
      res.replaceChildren(el('div', { class: 'result', html: `활성 S-box ${n}개 이상, 경로 확률 <b class="mono">(2<sup>−${v.q}</sup>)<sup>${n}</sup> = 2<sup>−${e}</sup></b> 이하<br>${e >= 128 ? '필요한 데이터가 평문 전체인 2¹²⁸개 이상이라, 경로 하나로는 공격할 수 없습니다.' : '2⁻¹²⁸보다 크므로 이 한계만으로는 안전하다고 말할 수 없습니다.'}` }),
        bars([['한계', e, true], ['블록', 128]], Math.max(300, e), (x) => `2^-${x}`));
    }
    box.append(slider('r', 'AES 라운드 수', 1, 8, (x) => `${x}라운드`), slider('q', 'S-box 최대 확률', 1, 7, (x) => `2^-${x}`), res);
    draw();
  }

  /* GF(2^8) */
  {
    const box = lab('lab-gf', 'GF(2⁸)에서 2와 3 곱하기');
    const f = bitField('x', 8, 0x6A, () => draw()), res = el('div', { class: 'result' });
    const line = (name, w, v) => el('div', { class: 'bitfield' }, el('span', { class: 'bf-label' }, name), bitView(v, w, '', w === 9 ? 9 : 4), el('output', { class: 'mono' }, hex(v, w === 9 ? 3 : 2)));
    function draw() {
      const x = f.get(), s = x << 1, over = s > 255;
      res.replaceChildren(...[line('한 칸 밀기', 9, s), over ? line('11B', 9, 0x11B) : el('p', { class: 'hint' }, '맨 왼쪽 비트가 0이라 넘치지 않습니다. 11B를 XOR하지 않습니다.'), line('2·x', 8, xtime(x)), line('3·x', 8, xtime(x) ^ x)]);
      res.append(el('p', { class: 'mono' }, `2·${hex(x, 2)} = ${over ? `${hex(s, 3)} ⊕ 11B = ` : ''}${hex(xtime(x), 2)},  3·${hex(x, 2)} = ${hex(xtime(x), 2)} ⊕ ${hex(x, 2)} = ${hex(xtime(x) ^ x, 2)}`));
    }
    box.append(f.node, res);
    draw();
  }

  /* MixColumns */
  {
    const box = lab('lab-mix', 'MixColumns에 차분 넣어 보기');
    let col = [0x6A, 0, 0, 0], least = Infinity;
    const res = el('div', { 'aria-live': 'polite' }), ins = col.map((v, i) => byteInput(`x${i}`, v, (x) => { col[i] = x; draw(); }));
    const load = (c) => { col = c; c.forEach((v, i) => ins[i].set(v)); draw(); };
    const cells = (c) => el('div', { class: 'state', style: 'max-width:200px' }, c.map((v) => el('i', { class: v ? 'on' : '' }, hex(v, 2))));
    const sparse = (n) => { const c = [0, 0, 0, 0]; while (c.filter(Boolean).length < n) c[rand(4)] = 1 + rand(255); return c; };
    function draw() {
      const y = mixColumn(col), a = col.filter(Boolean).length, b = y.filter(Boolean).length;
      if (a) least = Math.min(least, a + b);
      res.replaceChildren(el('div', { class: 'cols' }, el('div', {}, el('b', {}, `입력 (활성 ${a}칸)`), cells(col)), el('div', {}, el('b', {}, `출력 (활성 ${b}칸)`), cells(y))),
        el('p', { html: a ? `활성 칸의 합: ${a} + ${b} = <b class="hotc">${a + b}</b>. 지금까지 넣은 입력 중 가장 작은 합은 ${least}입니다.` : '차분이 0이면 분기수를 셀 때 빼고 생각합니다.' }));
    }
    box.append(el('div', { class: 'row' }, ins.map((i) => i.node), el('span', { class: 'hint' }, '16진수로 바꿀 수 있습니다.')),
      el('div', { class: 'row' }, [1, 2, 3].map((n) => el('button', { type: 'button', class: 'ghost', onclick: () => load(sparse(n)) }, `활성 ${n}칸 무작위`)),
        el('button', { type: 'button', class: 'ghost', onclick: () => load([0x6A, 0x6A, 0, 0]) }, '6A 6A 00 00')), res);
    draw();
  }

  /* 4라운드 활성 패턴 */
  {
    const box = lab('lab-aes', '4라운드 활성 패턴 만들기');
    const zero = () => new Array(16).fill(0);
    let s;
    const view = el('div', { class: 'aes' }), msg = el('p', { class: 'q-msg', role: 'status' }), sum = el('div', { class: 'result', 'aria-live': 'polite' });
    const w = (p, c) => p.slice(4 * c, 4 * c + 4).reduce((a, b) => a + b, 0);
    const reset = () => { s = [zero(), zero(), zero(), zero()]; s[0][0] = 1; settle(); };
    // 앞 라운드가 바뀌어 규칙에 어긋난 열은 모두 활성으로 채운다
    function settle() {
      for (let r = 0; r < 3; r++) {
        const q = shiftRows(s[r]);
        for (let c = 0; c < 4; c++) { const a = w(q, c), b = w(s[r + 1], c); if (!a ? b : a + b < 5) s[r + 1].fill(a ? 1 : 0, 4 * c, 4 * c + 4); }
      }
    }
    function toggle(r, i) {
      const next = [...s[r]]; next[i] ^= 1;
      msg.className = 'q-msg'; msg.textContent = '';
      if (r) {
        const c = i >> 2, a = w(shiftRows(s[r - 1]), c), b = w(next, c);
        const bad = !a ? '이 열은 MixColumns에 들어온 차분이 0이라 활성이 될 수 없습니다.' : a + b < 5 ? `이 열은 입력 활성이 ${a}칸이라 출력이 ${5 - a}칸 이상이어야 합니다.` : '';
        if (bad) { msg.className = 'q-msg no'; msg.textContent = bad; return; }
      } else if (!next.includes(1)) { msg.className = 'q-msg no'; msg.textContent = '차분이 0이 아니어야 하므로 한 칸은 남겨야 합니다.'; return; }
      s[r] = next; settle(); draw(); $(`[data-c="${r}-${i}"]`, view).focus({ preventScroll: true });
    }
    function draw() {
      const n = s.map((p) => p.reduce((a, b) => a + b, 0)), total = n.reduce((a, b) => a + b, 0);
      // 화면은 행 우선, 배열은 열 우선
      const order = Array.from({ length: 16 }, (_, k) => (k >> 2) + 4 * (k % 4));
      view.replaceChildren(...s.map((p, r) => el('div', {}, el('b', {}, `${r + 1}라운드: ${n[r]}개`),
        el('div', { class: 'state' }, order.map((i) => el('button', { type: 'button', class: p[i] ? 'on' : '', 'data-c': `${r}-${i}`, 'aria-pressed': !!p[i], 'aria-label': `${r + 1}라운드 ${i % 4 + 1}행 ${(i >> 2) + 1}열`, onclick: () => toggle(r, i) }))),
        r < 3 ? [el('small', {}, 'ShiftRows 뒤'), el('div', { class: 'state small' }, order.map((i) => el('i', { class: shiftRows(p)[i] ? 'on' : '' })))] : null)));
      if (total === 25) Store.solve('l3-pattern');
      sum.innerHTML = `합계 ${n.join(' + ')} = <b class="hotc">${total}</b>개. 목표는 25개입니다.${total === 25 ? ' <b class="okc">최솟값에 도달했습니다.</b>' : ''}${Store.data.solved['l3-pattern'] && total !== 25 ? ' (해결한 문제)' : ''}`;
    }
    box.append(el('p', { class: 'hint' }, '큰 칸은 각 라운드 S-box에 들어가는 활성 바이트입니다. 눌러서 켜고 끌 수 있습니다. 분기수 규칙에 어긋나면 바뀌지 않습니다. 합계를 25개로 만들어 보세요.'),
      view, msg, sum, el('div', { class: 'row' }, el('button', { type: 'button', class: 'ghost', onclick: () => { reset(); msg.textContent = ''; draw(); } }, '처음부터')));
    reset(); draw();
  }

  mountQuizzes({
    'l3-branch': { q: 'MixColumns에 활성 바이트가 2개인 열을 넣으면, 출력의 활성 바이트는 최소 몇 개인가요?', type: 'num', answer: 3, near: [[5, '입력과 출력을 더한 값의 최솟값입니다.'], [4, '4개가 나오는 경우가 많지만 더 적을 수도 있습니다.']], hint: '입력과 출력의 활성 수를 더하면 5 이상입니다.', sol: '2 + 출력 ≥ 5이므로 출력은 3개 이상입니다.' },
    'l3-c1c3': { q: 'MixColumns를 분기수가 4인 행렬로 바꾼다면, 같은 논리로 4라운드에서 보장되는 최소 활성 S-box는 몇 개인가요?', type: 'num', answer: 16, near: [[25, '분기수가 5일 때의 값입니다.'], [20, '열 하나가 만드는 수와 활성 열의 수가 모두 바뀝니다.'], [8, '더하지 않고 곱합니다.']], hint: '세 단계의 5를 모두 4로 바꿔 보세요.', sol: '활성 열 하나가 4개 이상을 만들고, c₁ + c₃ ≥ 4입니다. 따라서 4 × 4 = 16개 이상입니다.' },
    'l3-1': { q: 'GF(2⁸)에서 2·80은 얼마인가요? 80은 16진수입니다.', type: 'hex', answer: 0x1B, near: [[0x100, '8비트를 넘쳤으므로 11B를 XOR해야 합니다.'], [0, '넘친 비트를 버리기만 하면 안 됩니다. 11B를 XOR하세요.']], hint: '80 = 1000 0000입니다. 밀면 넘칩니다.', sol: '80을 왼쪽으로 밀면 100이 되어 8비트를 넘칩니다. 100 ⊕ 11B = 1B입니다.' },
    'l3-2': { q: '8라운드 AES의 모든 경로 확률은 얼마 이하인가요? 2의 거듭제곱으로 답하세요.', type: 'pow2', answer: -300, near: [[-150, '4라운드의 한계입니다.'], [-50, '활성 S-box 하나의 확률은 2⁻⁶입니다.'], [-56, '지수를 더하지 말고 곱하세요.']], hint: '8라운드의 최소 활성 S-box는 50개입니다.', sol: '최소 활성 S-box가 50개이므로 (2⁻⁶)⁵⁰ = 2⁻³⁰⁰ 이하입니다.' },
    'l3-3': { q: '비트 치환만 쓰는 암호는 왜 분기수가 2를 넘지 못하나요?', choices: [
      ['활성 비트가 하나인 차분을 넣으면 출력도 활성 비트가 하나이기 때문에', true], ['비트 치환은 선형이 아니기 때문에', false, '비트 치환은 선형입니다. MixColumns도 선형이지만 분기수는 5입니다.'],
      ['S-box의 크기가 4비트로 작기 때문에', false, 'S-box가 8비트여도 비트 치환만 쓰면 마찬가지입니다.'], ['키 덧셈이 차분을 지우기 때문에', false, '키 덧셈은 차분을 바꾸지 않습니다.']],
      sol: '활성 비트가 하나인 차분을 넣으면 출력에서도 활성 비트가 하나입니다. 입력 1칸과 출력 1칸이므로 합이 2인 경우가 항상 있습니다.' },
    'l3-code': { q: '완성한 <code>mix_column([1, 2, 3, 4])</code>의 결과 네 바이트를 이어서 16진수 여덟 자리로 적으세요.', type: 'hex', answer: 0x0304090A, near: [[0x05050505, '행렬 곱의 합은 XOR입니다.']], hint: '첫 바이트는 2·01 ⊕ 3·02 ⊕ 03 ⊕ 04입니다.', sol: '03 04 09 0A입니다. 첫 바이트는 02 ⊕ 06 ⊕ 03 ⊕ 04 = 03입니다.' },
  });

  mountDrill($('#drill'), 'l3', {
    'GF(2⁸) 곱셈': () => { const x = 1 + rand(255), m = 2 + rand(2), y = xtime(x) ^ (m === 3 ? x : 0); return { q: `GF(2⁸)에서 <b class="mono">${m}·${hex(x, 2)}</b>는?`, type: 'hex', answer: y, sol: `2·${hex(x, 2)} = ${x > 127 ? `${hex(x << 1, 3)} ⊕ 11B = ` : ''}${hex(xtime(x), 2)}${m === 3 ? `, 3·${hex(x, 2)} = ${hex(xtime(x), 2)} ⊕ ${hex(x, 2)} = ${hex(y, 2)}` : ''}` }; },
    'ShiftRows': () => { const r = rand(4), c = rand(4), to = (c - r + 4) % 4; return { q: `${r + 1}행 ${c + 1}열의 바이트는 ShiftRows 뒤에 몇 열에 있나요? (1행은 그대로, 2행은 왼쪽으로 1칸, 3행은 2칸, 4행은 3칸 밉니다.)`, type: 'num', answer: to + 1, sol: `왼쪽으로 ${r}칸 밀리므로 ${to + 1}열입니다.` }; },
    '확률의 한계': () => { const n = LEAST[rand(8)], q = 2 + rand(5); return { q: `S-box의 최대 확률이 2<sup>−${q}</sup>이고 활성 S-box가 ${n}개 이상이면, 경로 확률은 얼마 이하인가요?`, type: 'pow2', answer: -q * n, sol: `(2^-${q})^${n} = 2^-${q * n}` }; },
  });
})();
