(() => {
  const { hex, rand, aesKeys, aesEncrypt, aesTables, randomBytes, SBOX } = Ciphers;
  const xor = (list) => list.reduce((a, b) => a ^ b, 0);
  const classify = (v, all) => { const n = new Set(v).size; return n === 1 ? 'C' : n === all ? 'A' : xor(v) === 0 ? 'B' : '?'; };
  const COLOR = { C: '', A: 'on', B: 'key', '?': 'badb' };
  const NAME = { C: '모두 같은 값', A: '모두 다른 값', B: 'XOR 합이 0', '?': 'XOR 합이 0이 아님' };
  const lambdaSet = (pos) => { const base = randomBytes(); return Array.from({ length: 256 }, (_, v) => { const p = base.slice(); p[pos] = v; return p; }); };

  /* 묶음 분류 */
  {
    const box = lab('lab-class', '값 16개를 C, A, B로 나누기');
    const shuffled = () => Array.from({ length: 16 }, (_, i) => i).sort(() => Math.random() - 0.5);
    // 합만 0: 서로 다른 값이 아니면서 XOR이 0인 묶음. S-box를 지나면 합이 0이 아닌 것을 고른다
    const balanced = () => { let v; do { v = Array.from({ length: 15 }, () => rand(16)); v.push(xor(v)); } while (classify(v, 16) !== 'B' || classify(v.map((x) => SBOX[x]), 16) !== '?'); return v; };
    const make = [() => new Array(16).fill(rand(16)), shuffled, balanced];
    let v = shuffled();
    const grid = el('div', { class: 'keys' }), res = el('div', { class: 'result', 'aria-live': 'polite' }), tabs = chips(['C로 만들기', 'A로 만들기', 'B로 만들기'], 1, (i) => { v = make[i](); draw(); });
    function draw(note = '') {
      const c = classify(v, 16), bits = [3, 2, 1, 0].map((b) => v.filter((x) => (x >> b) & 1).length);
      grid.replaceChildren(...v.map((x) => el('i', { class: c === 'A' || c === 'B' ? 'in' : '' }, hex(x))));
      res.innerHTML = `${note}<b>${c === '?' ? '알 수 없음' : c}</b>: 서로 다른 값 ${new Set(v).size}개, 모두 XOR하면 <b class="mono">${hex(xor(v))}</b><br>비트 자리마다 1인 값의 수: <span class="mono">${bits.join(', ')}</span>${bits.every((n) => n % 2 === 0) ? ' (모두 짝수)' : ' (홀수인 자리가 있어 합이 0이 아님)'}`;
    }
    box.append(tabs.node, grid, res, el('div', { class: 'row' }, button('S-box에 통과시키기', () => { const old = classify(v, 16); v = v.map((x) => SBOX[x]); draw(`S-box를 지나 ${old === '?' ? '?' : old}에서 ${classify(v, 16)}로 바뀐 결과입니다.<br>`.replace(/([ABC])에서 \1로 바뀐 결과입니다/, '$1가 그대로 유지됐습니다')); }), button('키 더하기', () => { const k = 1 + rand(15); v = v.map((x) => x ^ k); draw(`모든 값에 ${hex(k)}를 XOR했습니다.<br>`); }, true)));
    draw();
  }

  /* Λ-set 추적 */
  {
    const box = lab('lab-lambda', 'Λ-set 256개를 단계마다 분류하기');
    let pos = 0, round = 0, sel = [0, 0], steps, second;
    const run = () => { const k = aesKeys(4), log = []; lambdaSet(pos).forEach((p, t) => { let n = 0; const put = (name, s) => { (log[n] ||= [name, Array.from({ length: 16 }, () => [])])[1].forEach((l, i) => { l[t] = s[i]; }); n++; }; put('평문', p); aesEncrypt(p, k, put); }); return log; };
    const roll = () => { steps = run(); second = run(); };
    // 합이 우연히 0이 된 것을 B로 적지 않도록 키가 다른 두 묶음으로 확인한다
    const kind = (s, i) => { const a = classify(steps[s][1][i], 256), b = classify(second[s][1][i], 256); return a === b ? a : '?'; };
    const view = el('div', { class: 'steps' }), res = el('div', { class: 'result', 'aria-live': 'polite' });
    const tabs = chips(['평문', '1라운드', '2라운드', '3라운드', '4라운드'], 0, (r) => { round = r; sel = [shown()[0], sel[1]]; draw(); });
    const shown = () => steps.map((s, i) => i).filter((i) => (round ? steps[i][0].startsWith(`${round}R`) : i === 0));
    function draw() {
      view.replaceChildren(...shown().map((s) => el('div', {}, el('b', {}, steps[s][0].replace(/^\dR /, '')), aesState((i) => { const c = kind(s, i); return [c, `${COLOR[c]}${sel[0] === s && sel[1] === i ? ' pick' : ''}`, NAME[c]]; }, (i) => { sel = [s, i]; if (!round && i !== pos) { pos = i; roll(); } draw(); }))));
      const v = steps[sel[0]][1][sel[1]];
      res.innerHTML = `${steps[sel[0]][0]}, (${sel[1] % 4}, ${sel[1] >> 2}) 바이트: 서로 다른 값 <b>${new Set(v).size}개</b>, XOR 합 <b class="mono">${hex(xor(v), 2)}</b><br><span class="mono">${v.slice(0, 8).map((x) => hex(x, 2)).join(' ')} …</span>`;
    }
    box.append(tabs.node, view, res, el('div', { class: 'row' }, button('새 키', () => { roll(); draw(); }, true)),
      el('p', { class: 'hint' }, '평문 화면에서 칸을 누르면 0부터 255까지 지나는 바이트를 옮길 수 있습니다. 4라운드의 SubBytes를 지나면 B가 깨집니다.'));
    roll(); draw();
  }

  /* 마지막 키 바이트 */
  const survivors = (sets, i) => {
    const { I } = aesTables();
    return Array.from({ length: 256 }, (_, k) => k).filter((k) => sets.every((s) => { let x = 0; for (const c of s) x ^= I[c[i] ^ k]; return x === 0; }));
  };
  {
    const box = lab('lab-key', '4라운드 마지막 키 바이트 찾기');
    let k, sets;
    const res = el('div', { 'aria-live': 'polite' }), all = el('div');
    const fresh = () => { k = aesKeys(4); sets = []; all.replaceChildren(); };
    const add = () => { if (sets.length < 4) sets.push(lambdaSet(0).map((p) => aesEncrypt(p, k))); all.replaceChildren(); draw(); };
    function draw() {
      const s = survivors(sets, 0), one = s.length === 1;
      res.replaceChildren(el('p', {}, `Λ-set ${sets.length}개 · 첫 바이트의 후보 ${s.length}개${s.length <= 8 ? `: ${s.map((v) => hex(v, 2)).join(', ')}` : ''}`),
        el('div', { class: 'keys dense', role: 'img', 'aria-label': `남은 키 후보 ${s.length}개` }, Array.from({ length: 256 }, (_, v) => el('i', { class: s.includes(v) ? (one ? 'in ans' : 'in') : '' }, hex(v, 2)))),
        el('p', { html: one ? `실제 키 바이트 <b class="mono okc">${hex(k[4][0], 2)}</b>와 같습니다.` : sets.length ? '틀린 후보가 우연히 남았습니다. Λ-set을 하나 더 넣어 보세요.' : '아직 지운 후보가 없습니다.' }));
    }
    box.append(el('div', { class: 'row' }, button('Λ-set 추가', add), button('16바이트 모두 보기', () => {
      if (!sets.length) { all.replaceChildren(el('p', {}, 'Λ-set을 먼저 추가하세요.')); return; }
      const n = k[4].map((_, i) => survivors(sets, i)), prod = n.reduce((p, s) => p * s.length, 1);
      all.replaceChildren(el('div', { class: 'aes' }, el('div', {}, el('b', {}, '바이트별 후보 수'), aesState((i) => [String(n[i].length), n[i].length === 1 ? 'okb' : 'key']))), el('p', {}, prod === 1 ? `키 16바이트가 모두 정해졌습니다: ${n.map((s) => hex(s[0], 2)).join(' ')}` : `마지막 라운드 키의 조합은 ${prod.toLocaleString()}개 남았습니다.`));
    }, true), button('새 키', () => { fresh(); draw(); }, true)), res, all);
    fresh(); draw();
  }

  /* 필요한 집합 수 */
  {
    const box = lab('lab-count', '필요한 집합 수 계산하기');
    let g = 40, t = 8;
    const res = el('div', { class: 'result', 'aria-live': 'polite' });
    const draw = () => { const m = Math.floor(g / t) + 1; res.innerHTML = `남는 틀린 키의 기댓값은 2<sup>${g} − ${t}m</sup>입니다. 1보다 작아지는 가장 작은 m은 <b class="big keyc">${m}</b>개이고, 그때 기댓값은 2<sup>${String(g - t * m).replace('-', '−')}</sup>입니다.`; };
    box.append(slider('추측하는 키 비트 수', 8, 128, g, (v) => { g = v; draw(); }, (v) => `${v}비트`), slider('확인하는 비트 수 t', 1, 32, t, (v) => { t = v; draw(); }, (v) => `${v}비트`), res, el('p', { class: 'hint' }, '4라운드 공격은 8비트와 8비트, 5라운드 공격은 40비트와 8비트입니다.'));
    draw();
  }

  mountQuizzes({
    'l8-1': { q: '0부터 15까지(4비트) 모두 XOR하면 얼마인가요?', type: 'num', answer: 0, near: [[120, '더한 값입니다. XOR을 구하세요.'], [15, '15까지 가면 짝이 맞아 0이 됩니다. 0부터 14까지의 XOR이 15입니다.']], hint: '비트 자리마다 1인 값이 몇 개인지 세어 보세요.', sol: [
      '0',
      'XOR은 비트 자리마다 따로 계산합니다. 한 자리에서 1이 짝수 개면 결과는 0, 홀수 개면 1입니다.',
      '0부터 15까지 쓰면 비트 네 개의 모든 조합이 한 번씩 나옵니다. 어느 자리를 보아도 절반인 8개가 1이고 8개가 0입니다. 예를 들어 맨 앞자리는 8부터 15까지의 8개가 1입니다.',
      '8은 짝수이므로 네 자리가 모두 0이 됩니다. 답은 0입니다.',
      '둘씩 짝지어 봐도 됩니다. 0 ⊕ 1 = 1, 2 ⊕ 3 = 1처럼 여덟 쌍이 모두 1이 되고, 1을 8번 XOR하면 0입니다.',
    ] },
    'l8-mix': { q: '한 열이 A, C, C, C일 때 MixColumns를 지나면 무엇이 되나요?', choices: [['A, A, A, A', true], ['A, C, C, C', false, 'MixColumns는 한 바이트를 네 바이트 모두에 섞습니다.'], ['B, B, B, B만 보장된다', false, 'B이기도 하지만, 더 강한 성질이 보장됩니다.'], ['알 수 없다', false, '곱셈과 상수 덧셈이 일대일 대응이라는 점을 써 보세요.']], sol: [
      'A, A, A, A',
      'A는 256개가 모두 다른 값, C는 256개가 모두 같은 값이라는 뜻입니다.',
      'MixColumns의 첫 출력은 2·x₀ ⊕ 3·x₁ ⊕ x₂ ⊕ x₃입니다. x₁, x₂, x₃이 C이면 뒤의 세 항을 합친 값은 256번 내내 같은 상수입니다. 출력은 2·x₀ ⊕ 상수입니다.',
      'x₀은 256개가 모두 다릅니다. 0이 아닌 수를 곱하는 것은 되돌릴 수 있으므로 서로 다른 값은 곱한 뒤에도 서로 다릅니다. 같은 상수를 XOR해도 마찬가지입니다. 그래서 첫 출력은 A입니다.',
      '다른 세 출력도 x₀에 곱하는 수가 1이나 3으로 바뀔 뿐, 0은 아닙니다. 네 바이트가 모두 A입니다.',
    ] },
    'l8-general': { q: '키 32비트를 추측하고 집합마다 8비트를 확인합니다. 남는 틀린 키의 기댓값이 1보다 작으려면 집합이 적어도 몇 개 필요한가요?', type: 'num', answer: 5, near: [[4, '4개면 기댓값이 정확히 1입니다. 1보다 작아야 합니다.'], [6, '40비트를 추측할 때의 값입니다.']], hint: '2<sup>32 − 8m</sup> &lt; 1이 되는 m을 찾으세요.', sol: [
      '5',
      '틀린 키의 수는 약 2³²개입니다. 틀린 키 하나가 집합 하나를 우연히 통과할 확률은 8비트가 모두 맞을 확률인 2⁻⁸입니다.',
      '집합이 m개면 모두 통과해야 살아남으므로 확률은 (2⁻⁸)ᵐ = 2<sup>−8m</sup>입니다. 남는 틀린 키의 기댓값은 2³² × 2<sup>−8m</sup> = 2<sup>32 − 8m</sup>입니다.',
      'm을 늘려 봅니다.<table><tr><th>m</th><th>기댓값</th></tr><tr><td class="m">3</td><td class="m">2⁸ = 256</td></tr><tr><td class="m">4</td><td class="m">2⁰ = 1</td></tr><tr><td class="m">5</td><td class="m">2⁻⁸ ≈ 0.004</td></tr></table>',
      '1보다 <b>작아야</b> 하므로 m = 4로는 모자랍니다. 5개가 필요합니다.',
    ] },
    'l8-2': { q: '4라운드 공격에서 Λ-set을 3개 쓰면, 바이트 하나당 남는 틀린 후보의 기댓값은 약 얼마인가요? 가장 가까운 2의 거듭제곱으로 답하세요.', type: 'pow2', answer: -16, near: [[-24, '틀린 후보 하나가 남을 확률입니다. 후보 수 255를 곱하세요.'], [-8, 'Λ-set이 2개일 때의 값입니다.']], hint: '틀린 후보 255개가 각각 (2⁻⁸)³의 확률로 남습니다.', sol: [
      '2⁻¹⁶',
      '한 바이트의 키 후보는 256개이고 그중 틀린 것은 255개입니다.',
      '틀린 후보가 Λ-set 하나를 우연히 통과할 확률은 2⁻⁸입니다. 3개를 모두 통과할 확률은 (2⁻⁸)³ = 2⁻²⁴입니다.',
      '기댓값은 (틀린 후보 수) × (살아남을 확률)이므로 255 × 2⁻²⁴입니다. 255는 256 = 2⁸과 거의 같으니 2⁸ × 2⁻²⁴ = 2⁻¹⁶입니다.',
      '2⁻¹⁶ ≈ 0.000015개입니다. 틀린 후보는 사실상 남지 않습니다.',
    ] },
    'l8-3': { q: '3라운드 뒤의 B 바이트가 4라운드 SubBytes를 지나면 왜 B라고 할 수 없나요?', choices: [['B는 합만 0이라는 뜻이고, S-box는 비선형이라 합이 0인 성질을 지키지 않기 때문', true], ['S-box가 일대일 대응이 아니기 때문', false, 'AES의 S-box는 일대일 대응입니다. A가 A로 남는 이유입니다.'], ['라운드 키를 더하면 합이 바뀌기 때문', false, '같은 키를 256번 XOR하면 사라집니다. 키 덧셈은 B를 지킵니다.'], ['ShiftRows가 바이트를 옮기기 때문', false, '자리가 바뀌어도 바이트의 성질은 그대로입니다.']], sol: [
      'B는 합만 0이라는 뜻이고, S-box는 그 성질을 지키지 않기 때문',
      'B는 256개를 모두 XOR하면 0이라는 것만 알려 줍니다. 어떤 값이 몇 번 나오는지는 알려 주지 않습니다.',
      '선형인 단계에서는 “먼저 합치고 통과시킨 값”과 “통과시키고 합친 값”이 같습니다. 그래서 합 0이 유지됩니다. S-box는 비선형이라 둘이 다릅니다.',
      '1강의 S-box로 작은 예를 봅시다. 1 ⊕ 2 ⊕ 3 = 0입니다. 하지만 S(1) ⊕ S(2) ⊕ S(3) = 4 ⊕ D ⊕ 1 = 8로 0이 아닙니다.',
      'A는 다릅니다. 모든 값이 한 번씩 나오므로 일대일인 S-box를 지나도 모든 값이 한 번씩 나옵니다. 그래서 A는 A로 남습니다.',
    ] },
    'l8-4': { q: '4라운드 공격에서 Λ-set을 하나만 쓰면 바이트마다 후보가 평균 약 2개 남습니다. 마지막 라운드 키 16바이트의 조합은 대략 몇 개인가요? 10진수로 답하세요.', type: 'num', answer: 65536, near: [[32, '더하지 말고 곱하세요. 바이트마다 따로 고를 수 있습니다.'], [256, '8바이트일 때의 값입니다.']], hint: '바이트마다 2가지씩 16번 고릅니다.', sol: [
      '65536',
      '한 바이트에 남는 후보를 셉니다. 정답은 항상 남으므로 1개이고, 틀린 후보 255개는 각각 1/256의 확률로 남아 평균 255/256 ≈ 1개입니다. 합하면 약 2개입니다.',
      '키 16바이트를 모두 정하려면 바이트마다 두 후보 중 하나를 고릅니다. 고르는 방법은 2 × 2 × … × 2로 16번 곱한 2¹⁶가지입니다.',
      '2¹⁶ = 65,536입니다. 2를 16번 더하는 것이 아니라 곱하는 이유는 각 바이트를 따로 고를 수 있기 때문입니다.',
      '이 정도면 하나씩 확인할 수 있으므로 Λ-set 하나로도 공격할 수 있습니다. 확인하려면 마지막 라운드 키에서 원래 키를 거꾸로 구하는 AES의 키 스케줄이 필요합니다.',
    ] },
    'l8-code': { q: '완성한 코드의 [2]에서 Λ-set 1개를 썼을 때, 후보가 가장 많이 남은 바이트의 후보 수는 몇 개인가요?', type: 'num', answer: 4, hint: 'S-box를 거꾸로 통과시킨 값 256개의 XOR이 0인 k만 남깁니다.', sol: [
      '4',
      '바이트마다 키 후보 k를 0부터 255까지 시험합니다. 암호문 256개의 그 바이트에 k를 XOR하고 S-box를 거꾸로 지난 뒤, 256개를 모두 XOR합니다.',
      '결과가 0인 k만 남깁니다. 올바른 k는 항상 남고, 틀린 k는 1/256의 확률로 우연히 남습니다.',
      '바이트마다 평균 2개쯤 남지만 우연이라 들쭉날쭉합니다. 이 실행에서는 마지막 바이트에 4개가 남아 가장 많습니다. 정답 1개와 우연히 남은 3개입니다.',
      'Λ-set을 2개 쓰면 두 번 모두 통과해야 하므로 모든 바이트가 1개로 줄어듭니다.',
    ] },
  });

  mountDrill($('#drill'), 'l8', {
    'XOR 합': () => { const v = Array.from({ length: 5 }, () => rand(16)), a = xor(v); return { q: `<b class="mono">${v.map((x) => hex(x)).join(', ')}</b>를 모두 XOR하면?`, type: 'hex', answer: a, sol: `${v.map((x) => x.toString(2).padStart(4, '0')).join(' ⊕ ')} = ${a.toString(2).padStart(4, '0')} = ${hex(a)}` }; },
    '필요한 집합 수': () => { const g = 8 * (1 + rand(12)), t = [4, 8, 16][rand(3)], m = Math.floor(g / t) + 1; return { q: `키 <b>${g}비트</b>를 추측하고 집합마다 <b>${t}비트</b>를 확인합니다. 남는 틀린 키의 기댓값이 1보다 작으려면 집합이 적어도 몇 개 필요한가요?`, type: 'num', answer: m, sol: `2<sup>${g} − ${t}m</sup> &lt; 1이면 m &gt; ${g / t}이므로 ${m}개입니다.` }; },
  });
})();
