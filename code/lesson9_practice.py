"""9강 실습: Mini-AES의 불가능 차분 공격

TODO를 채운 뒤 실행: python3 lesson9_practice.py
풀이는 lesson9_solution.py에 있다.
"""
import random

SBOX = [0xE, 0x4, 0xD, 0x1, 0x2, 0xF, 0xB, 0x8,
        0x3, 0xA, 0x6, 0xC, 0x5, 0x9, 0x0, 0x7]
INV_SBOX = [SBOX.index(v) for v in range(16)]


def gmul(a, b):
    """GF(2^4)의 곱셈. 4비트를 넘치면 x^4 + x + 1(0x13)을 XOR한다."""
    r = 0
    while b:
        if b & 1:
            r ^= a
        a <<= 1
        if a & 0x10:
            a ^= 0x13
        b >>= 1
    return r


# 상태는 니블 4개 [c0, c1, c2, c3]이고 행렬로는 [[c0, c2], [c1, c3]]이다.
def nibble_sub(s):
    return [SBOX[x] for x in s]


def shift_row(s):
    """두 번째 행의 두 니블(c1, c3)을 바꾼다."""
    return [s[0], s[3], s[2], s[1]]


def mix_column(s):
    """열마다 [[3, 2], [2, 3]]을 곱한다."""
    out = []
    for a, b in ((s[0], s[1]), (s[2], s[3])):
        out += [gmul(3, a) ^ gmul(2, b), gmul(2, a) ^ gmul(3, b)]
    return out


def add_key(s, k):
    return [a ^ b for a, b in zip(s, k)]


def encrypt(p, keys):
    """len(keys) - 1 라운드. 마지막 라운드에는 MixColumn이 없다. 라운드 키는 서로 독립인 무작위 값이다."""
    s = add_key(p, keys[0])
    last = len(keys) - 1
    for r in range(1, last + 1):
        s = shift_row(nibble_sub(s))
        if r != last:
            s = mix_column(s)
        s = add_key(s, keys[r])
    return s


def is_impossible_output(c1, c2):
    """암호문 차분이 대각선(c0, c3)이나 반대각선(c1, c2)에만 있는가"""
    # TODO 1: 차분 d를 구하고, d[1]과 d[2]가 모두 0이거나 d[0]과 d[3]이 모두 0이면 True
    raise NotImplementedError("TODO 1 자리를 채우세요")


def enters_core(p1, p2, k0, k3):
    """K0의 c0, c3 니블을 (k0, k3)로 추측했을 때, 1라운드 뒤 첫 열에 활성 니블이 정확히 하나인가"""
    # TODO 2: 두 평문의 c0, c3에 추측한 키를 XOR하고 S-box를 지난 차분 a, b를 구한다.
    #         ShiftRow 뒤에는 (a, b)가 첫 열에 오므로 [[3, 2], [2, 3]]을 곱한다.
    #         두 결과 중 정확히 하나만 0이면 True
    raise NotImplementedError("TODO 2 자리를 채우세요")


def attack(pairs):
    """pairs: 걸러진 (평문 쌍, 암호문 쌍) 목록. 남은 (k0, k3) 후보를 돌려준다."""
    # TODO 3: 256개 후보 중, 어떤 쌍에서든 enters_core가 True가 되는 후보를 지운다.
    raise NotImplementedError("TODO 3 자리를 채우세요")


def nib(v):
    return [(v >> s) & 0xF for s in (12, 8, 4, 0)]


def main():
    rng = random.Random(9)
    print("[1] 4라운드 불가능 차분 확인: 니블 하나만 다른 모든 평문 쌍")
    keys = [nib(rng.getrandbits(16)) for _ in range(5)]
    table = [encrypt(nib(x), keys) for x in range(1 << 16)]
    hit = total = 0
    for pos in range(4):
        shift = 12 - 4 * pos
        for x in range(1 << 16):
            for d in range(1, 16):
                y = x ^ (d << shift)
                if x < y:
                    total += 1
                    hit += is_impossible_output(table[x], table[y])
    print(f"    {total}쌍 중 대각선이나 반대각선에만 차분이 있는 쌍: {hit}개")
    print(f"    무작위 치환이었다면 약 {total * 2 / 256:.0f}개")

    print("[2] 5라운드 공격")
    keys = [nib(rng.getrandbits(16)) for _ in range(6)]
    pairs = []
    for _ in range(1 << 13):
        p1 = [rng.randrange(16) for _ in range(4)]
        p2 = [p1[0] ^ rng.randrange(1, 16), p1[1], p1[2], p1[3] ^ rng.randrange(1, 16)]
        c1, c2 = encrypt(p1, keys), encrypt(p2, keys)
        if is_impossible_output(c1, c2):
            pairs.append(((p1, p2), (c1, c2)))
    print(f"    평문 쌍 2^13개 중 걸러진 쌍: {len(pairs)}개 (예상 2^6 = 64)")
    for n in (8, 16, 32, len(pairs)):
        alive = attack(pairs[:n])
        print(f"    걸러진 쌍 {n:3d}개: 남은 후보 {len(alive)}개")
    print(f"    남은 후보 {sorted(alive)}, 정답 {(keys[0][0], keys[0][3])}")


if __name__ == "__main__":
    main()
