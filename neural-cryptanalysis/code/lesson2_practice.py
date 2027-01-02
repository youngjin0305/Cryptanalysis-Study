"""2강 실습: SPECK-32/64의 차분을 직접 재 본다.

[1] 모듈러 덧셈의 차분 확률
[2] 입력 차분 (0040, 0000)이 한 라운드 뒤 (8000, 8000)이 되는 확률
[3] 첫 라운드는 키와 상관없이 차분을 정할 수 있다(1-round free)
실행: python3 lesson2_practice.py   (numpy와 같은 폴더의 speck.py 필요)

풀이는 lesson2_solution.py에 있다.
"""
from collections import Counter

import numpy as np

from speck import MASK, enc_round, rol, ror

N = 1 << 20


def add_diff_counts(dx, dy, rng):
    """z = x ⊞ y에서 입력 차분이 (dx, dy)일 때 출력 차분 Δz의 분포"""
    x = rng.integers(0, 1 << 16, N, dtype=np.uint32)
    y = rng.integers(0, 1 << 16, N, dtype=np.uint32)
    # TODO 1: (x ⊞ y)와 ((x ⊕ dx) ⊞ (y ⊕ dy))의 XOR를 구한다. 덧셈 뒤에 & MASK를 잊지 않는다.
    raise NotImplementedError("TODO 1")
    return Counter(dz.tolist())


def round_diff(dl, dr, rng):
    """한 라운드 뒤의 차분 분포 (무작위 값, 무작위 키)"""
    l = rng.integers(0, 1 << 16, N, dtype=np.uint32)
    r = rng.integers(0, 1 << 16, N, dtype=np.uint32)
    k = rng.integers(0, 1 << 16, N, dtype=np.uint32)
    # TODO 2: (l, r)과 (l ⊕ dl, r ⊕ dr)을 같은 키 k로 한 라운드 암호화해 a, b에 넣는다.
    raise NotImplementedError("TODO 2")
    return Counter(zip((a[0] ^ b[0]).tolist(), (a[1] ^ b[1]).tolist()))


def first_round_free(rng):
    """1라운드 출력 = (키 0으로 암호화한 출력) ⊕ (k, k) 인지 확인"""
    l = rng.integers(0, 1 << 16, 1000, dtype=np.uint32)
    r = rng.integers(0, 1 << 16, 1000, dtype=np.uint32)
    k = rng.integers(0, 1 << 16, 1000, dtype=np.uint32)
    # TODO 3: 키 k로 암호화한 결과 a와 키 0으로 암호화한 결과 z를 구한다.
    raise NotImplementedError("TODO 3")
    return bool(np.all(a[0] == z[0] ^ k) and np.all(a[1] == z[1] ^ k))


def main():
    rng = np.random.default_rng(2)
    print("[1] Δx = 0001, Δy = 0000일 때 x ⊞ y의 차분")
    c = add_diff_counts(0x0001, 0, rng)
    for d, n in c.most_common(4):
        print(f"    {d:04x}: {n / N:.4f}")
    c = add_diff_counts(0x8000, 0, rng)
    print(f"    Δx = 8000이면 출력 차분 8000의 비율: {c[0x8000] / N:.4f}")

    print("[2] (0040, 0000) 한 라운드 뒤")
    c = round_diff(0x0040, 0x0000, rng)
    for (dl, dr), n in c.most_common(3):
        print(f"    ({dl:04x}, {dr:04x}): {n / N:.4f}")

    print("[3] (0211, 0a04) 한 라운드 뒤에 가장 많이 나온 차분")
    c = round_diff(0x0211, 0x0A04, rng)
    (dl, dr), n = c.most_common(1)[0]
    print(f"    ({dl:04x}, {dr:04x}): {n / N:.4f} = 2^{np.log2(n / N):.2f}")

    print("[4] 첫 라운드 출력이 (영키 출력) ⊕ (k, k)인가:", first_round_free(rng))


if __name__ == "__main__":
    main()
