"""10강 실습: 1강의 SPN으로 보는 부메랑 공격과 렉탱글 공격

TODO를 채운 뒤 실행: python3 lesson10_practice.py
풀이는 lesson10_solution.py에 있다.
"""
import math
import random

SBOX = [0xE, 0x4, 0xD, 0x1, 0x2, 0xF, 0xB, 0x8,
        0x3, 0xA, 0x6, 0xC, 0x5, 0x9, 0x0, 0x7]
INV_SBOX = [SBOX.index(v) for v in range(16)]
SHIFTS = (12, 8, 4, 0)


def sub(x, box=SBOX):
    return sum(box[(x >> s) & 0xF] << s for s in SHIFTS)


def perm(x):
    """1강의 비트 치환. 두 번 적용하면 원래대로 돌아온다."""
    out = 0
    for i in range(4):
        for j in range(4):
            out |= ((x >> (15 - (4 * i + j))) & 1) << (15 - (4 * j + i))
    return out


PERM = [perm(x) for x in range(1 << 16)]


def encrypt(x, k):
    """1강과 같은 4라운드 SPN. 앞 2라운드가 E0, 뒤 2라운드가 E1이다."""
    for r in range(3):
        x = PERM[sub(x ^ k[r])]
    return sub(x ^ k[3]) ^ k[4]


def decrypt(c, k):
    x = sub(c ^ k[4], INV_SBOX) ^ k[3]
    for r in (2, 1, 0):
        x = sub(PERM[x], INV_SBOX) ^ k[r]
    return x


def boomerang_returns(enc, dec, p1, alpha, delta):
    """부메랑 하나를 던져서 돌아오면 True"""
    # TODO 1: p2 = p1 ^ alpha를 암호화해 c1, c2를 얻는다.
    #         c3 = c1 ^ delta, c4 = c2 ^ delta를 복호화해 p3, p4를 얻는다.
    #         p3 ^ p4 == alpha이면 돌아온 것이다.
    raise NotImplementedError("TODO 1 자리를 채우세요")


def boomerang_rate(enc, dec, alpha, delta, trials, rng):
    # TODO 2: 무작위 평문으로 부메랑을 trials번 던지고, 돌아온 비율을 돌려준다.
    raise NotImplementedError("TODO 2 자리를 채우세요")


def count_quartets(cipher_pairs, delta):
    """선택 평문만 쓰는 렉탱글 검사.

    cipher_pairs: 평문 차분이 alpha인 쌍들의 암호문 (cx, cy)
    두 쌍 (cx, cy), (cz, cw)가 cx ^ cz = cy ^ cw = delta를 만족하거나,
    순서를 바꿔 cx ^ cw = cy ^ cz = delta를 만족하면 사중쌍(quartet) 하나로 센다.
    """
    # TODO 3: 모든 쌍을 두 개씩 비교하면 너무 느리다. (cx, cy)를 사전에 넣어 두고,
    #         각 쌍마다 짝이 될 (cx ^ delta, cy ^ delta)와 (cy ^ delta, cx ^ delta)를 찾아본다.
    #         한 사중쌍을 두 번 세지 않도록 마지막에 2로 나눈다.
    raise NotImplementedError("TODO 3 자리를 채우세요")


def random_permutation(rng):
    table = list(range(1 << 16))
    rng.shuffle(table)
    inverse = [0] * (1 << 16)
    for x, y in enumerate(table):
        inverse[y] = x
    return table.__getitem__, inverse.__getitem__


def main():
    rng = random.Random(10)
    alpha, delta = 0x0B00, 0x0060
    trials = 40000
    print(f"[1] 부메랑: alpha = {alpha:04X}, delta = {delta:04X}, 키마다 {trials}번")
    for t in range(3):
        k = [rng.getrandbits(16) for _ in range(5)]
        r = boomerang_rate(lambda x: encrypt(x, k), lambda c: decrypt(c, k), alpha, delta, trials, rng)
        print(f"    SPN 키 {t + 1}: 돌아온 비율 {r:.5f} = 2^{math.log2(r):.2f}")
    enc, dec = random_permutation(rng)
    r = boomerang_rate(enc, dec, alpha, delta, trials, rng)
    print(f"    무작위 치환: 돌아온 횟수 {round(r * trials)}번 (예상 {trials / 65536:.1f}번)")

    n_pairs = 1 << 13
    print(f"[2] 렉탱글 (선택 평문만): 평문 쌍 {n_pairs}개")
    k = [rng.getrandbits(16) for _ in range(5)]
    for name, f in (("SPN", lambda x: encrypt(x, k)), ("무작위 치환", random_permutation(rng)[0])):
        pairs = []
        for _ in range(n_pairs):
            x = rng.getrandbits(16)
            pairs.append((f(x), f(x ^ alpha)))
        print(f"    {name}: 사중쌍 {count_quartets(pairs, delta)}개")


if __name__ == "__main__":
    main()
