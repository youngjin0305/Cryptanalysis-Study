/* 암호 계산 부품. 화면과 관련된 코드는 없다. code/ 폴더의 파이썬 실습 코드와 같은 규칙을 쓴다. */
const Ciphers = (() => {
  const hex = (v, w = 1) => (v >>> 0).toString(16).toUpperCase().padStart(w, '0');
  const popcount = (v) => { let n = 0; for (v >>>= 0; v; v &= v - 1) n++; return n; };
  const rand = (n) => Math.floor(Math.random() * n);

  /* ---------- 1강, 2강: 16비트 4라운드 SPN ---------- */
  const SBOX = [0xE, 4, 0xD, 1, 2, 0xF, 0xB, 8, 3, 0xA, 6, 0xC, 5, 9, 0, 7];
  const INV = SBOX.map((_, v) => SBOX.indexOf(v));

  // table[a][b] = S(x) ^ S(x ^ a) === b 인 x의 개수
  function makeDdt(sbox, outSize) {
    const n = sbox.length;
    const t = Array.from({ length: n }, () => new Array(outSize).fill(0));
    for (let a = 0; a < n; a++) for (let x = 0; x < n; x++) t[a][sbox[x] ^ sbox[x ^ a]]++;
    return t;
  }
  const DDT = makeDdt(SBOX, 16);

  // 상태의 니블. i = 0이 맨 왼쪽(1번 S-box)
  const nib = (v, i) => (v >> (12 - 4 * i)) & 15;
  const sub = (v) => (SBOX[v >> 12 & 15] << 12) | (SBOX[v >> 8 & 15] << 8) | (SBOX[v >> 4 & 15] << 4) | SBOX[v & 15];
  function perm(v) {
    let out = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out |= ((v >> (15 - (4 * i + j))) & 1) << (15 - (4 * j + i));
    return out;
  }
  let round = null; // S-box와 P를 합친 표. 실험을 빠르게 하려고 처음 쓸 때 만든다.
  function roundTable() {
    if (!round) { round = new Uint16Array(65536); for (let x = 0; x < 65536; x++) round[x] = perm(sub(x)); }
    return round;
  }
  const roundKeys = (master) => [16, 12, 8, 4, 0].map((s) => (master >>> s) & 0xFFFF);
  function beforeLastSbox(x, k) {
    const t = roundTable();
    return t[t[t[x ^ k[0]] ^ k[1]] ^ k[2]] ^ k[3];
  }
  const encrypt = (x, k) => sub(beforeLastSbox(x, k)) ^ k[4];

  const passesFilter = (y1, y2) => ((y1 ^ y2) & 0xF0F0) === 0;
  // 암호문 니블 a, b를 후보 키로 되돌렸을 때 차분이 target이 되는 키
  const votes = (a, b, target = 6) => {
    const out = [];
    for (let k = 0; k < 16; k++) if ((INV[a ^ k] ^ INV[b ^ k]) === target) out.push(k);
    return out;
  };
  function attack(keys, n, inputDiff = 0x0B00) {
    const count = new Uint16Array(256);
    const used = new Set();
    let passed = 0;
    while (used.size < n) {
      const x = rand(65536);
      if (used.has(x)) continue;
      used.add(x);
      const y1 = encrypt(x, keys), y2 = encrypt(x ^ inputDiff, keys);
      if (!passesFilter(y1, y2)) continue;
      passed++;
      const g1 = votes(nib(y1, 1), nib(y2, 1)), g2 = votes(nib(y1, 3), nib(y2, 3));
      for (const a of g1) for (const b of g2) count[a << 4 | b]++;
    }
    return { count, passed };
  }

  /* ---------- 3강: AES ---------- */
  const xtime = (a) => ((a << 1) ^ (a & 0x80 ? 0x11B : 0)) & 0xFF;
  function gmul(a, b) { let r = 0; for (; b; b >>= 1, a = xtime(a)) if (b & 1) r ^= a; return r; }
  const MIX = [[2, 3, 1, 1], [1, 2, 3, 1], [1, 1, 2, 3], [3, 1, 1, 2]];
  const mixColumn = (col) => MIX.map((row) => row.reduce((v, m, i) => v ^ gmul(col[i], m), 0));
  // 활성 패턴은 길이 16의 배열. r행 c열은 r + 4c번 칸
  const shiftRows = (p) => { const q = new Array(16).fill(0); for (let i = 0; i < 16; i++) { const r = i % 4, c = i >> 2; q[r + 4 * ((c - r + 4) % 4)] = p[i]; } return q; };

  /* ---------- 4강: DES ---------- */
  // DES_ROWS[i][행]은 16열을 16진수로 이은 문자열. 행 = 바깥쪽 두 비트, 열 = 가운데 네 비트
  const DES_ROWS = [
    ['E4D12FB83A6C5907', '0F74E2D1A6CB9538', '41E8D62BFC973A50', 'FC8249175B3EA06D'],
    ['F18E6B34972DC05A', '3D47F28EC01A69B5', '0E7BA4D158C6932F', 'D8A13F42B67C05E9'],
    ['A09E63F51DC7B428', 'D709346A285ECBF1', 'D6498F30B12C5AE7', '1AD069874FE3B52C'],
    ['7DE3069A1285BC4F', 'D8B56F03472C1AE9', 'A690CB7DF13E5284', '3F06A1D8945BC72E'],
    ['2C417AB6853FD0E9', 'EB2C47D150FA3986', '421BAD78F9C5630E', 'B8C71E2D6F09A453'],
    ['C1AF92680D34E75B', 'AF427C9561DE0B38', '9EF528C3704A1DB6', '432C95FABE17608D'],
    ['4B2EF08D3C975A61', 'D0B7491AE35C2F86', '14BDC37EAF680592', '6BD814A7950FE23C'],
    ['D2846FB1A93E50C7', '1FD8A374C56B0E92', '7B419CE206ADF358', '21E74A8DFC90356B'],
  ];
  const DES_P = [16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10, 2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25];
  const desRow = (x) => ((x >> 4) & 2) | (x & 1);
  const desCol = (x) => (x >> 1) & 15;
  const DES_S = DES_ROWS.map((rows) => Array.from({ length: 64 }, (_, x) => parseInt(rows[desRow(x)][desCol(x)], 16)));
  const DES_DDT = DES_S.map((s) => makeDdt(s, 16));
  const desP = (v) => DES_P.reduce((out, t) => ((out << 1) | ((v >>> (32 - t)) & 1)) >>> 0, 0);
  // 확장 E: 32비트에서 S-box 8개의 6비트 입력을 꺼낸다. i = 0이 S1
  const desE = (r) => Array.from({ length: 8 }, (_, i) => {
    let v = 0;
    for (let j = -1; j < 5; j++) v = (v << 1) | ((r >>> (31 - ((4 * i + j + 32) % 32))) & 1);
    return v;
  });
  // keys는 6비트 키 8개의 배열
  const desF = (r, keys) => desP(desE(r).reduce((v, e, i) => ((v << 4) | DES_S[i][e ^ keys[i]]) >>> 0, 0));
  const keyCandidates = (i, e1, e2, dy) => {
    const out = [];
    for (let k = 0; k < 64; k++) if ((DES_S[i][e1 ^ k] ^ DES_S[i][e2 ^ k]) === dy) out.push(k);
    return out;
  };
  return { hex, popcount, rand, SBOX, INV, makeDdt, DDT, nib, sub, perm, roundKeys, beforeLastSbox, encrypt, passesFilter, votes, attack, xtime, gmul, MIX, mixColumn, shiftRows,
    DES_ROWS, DES_S, DES_DDT, desRow, desCol, desP, desE, desF, keyCandidates };
})();
if (typeof module !== 'undefined') module.exports = Ciphers;
