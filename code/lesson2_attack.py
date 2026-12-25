"""2강 풀이: 4라운드 SPN의 마지막 라운드 키 8비트 복구 (강의자료 1번 PDF, p.35-48)

실행: python3 lesson2_attack.py      (파이썬 기본 기능만 사용)
"""
import random

SBOX = [0xE, 0x4, 0xD, 0x1, 0x2, 0xF, 0xB, 0x8,
        0x3, 0xA, 0x6, 0xC, 0x5, 0x9, 0x0, 0x7]
INV_SBOX = [SBOX.index(v) for v in range(16)]
SHIFTS = (12, 8, 4, 0)

INPUT_DIFF = 0x0B00     # 1강에서 찾은 경로의 시작 차분
# 경로의 끝(4라운드 S-box 직전) 차분은 0606: 2번, 4번 니블이 6, 1번, 3번 니블이 0


def sub(state):
    return sum(SBOX[(state >> s) & 0xF] << s for s in SHIFTS)


def perm(state):
    out = 0
    for i in range(4):
        for j in range(4):
            out |= ((state >> (15 - (4 * i + j))) & 1) << (15 - (4 * j + i))
    return out


def round_keys(master):
    return [(master >> (16 - 4 * r)) & 0xFFFF for r in range(5)]


def encrypt(x, keys):
    for r in range(3):
        x = perm(sub(x ^ keys[r]))
    return sub(x ^ keys[3]) ^ keys[4]


def make_pairs(n, keys, rng):
    """차분이 INPUT_DIFF인 평문 쌍 n개를 암호화해 암호문 쌍만 돌려준다."""
    pairs = []
    for x in rng.sample(range(1 << 16), n):
        pairs.append((encrypt(x, keys), encrypt(x ^ INPUT_DIFF, keys)))
    return pairs


def passes_filter(y1, y2):
    """1번, 3번 니블의 암호문 차분이 0인가? (키를 몰라도 확인할 수 있다)"""
    return (y1 ^ y2) & 0xF0F0 == 0


def attack(pairs):
    """count[L1][L2] = 후보 키 (L1, L2)로 복호화했을 때 차분이 (6, 6)인 쌍의 수"""
    count = [[0] * 16 for _ in range(16)]
    for y1, y2 in pairs:
        if not passes_filter(y1, y2):
            continue
        a1, a2 = (y1 >> 8) & 0xF, (y2 >> 8) & 0xF     # 2번 니블
        b1, b2 = y1 & 0xF, y2 & 0xF                   # 4번 니블
        good1 = [k for k in range(16) if INV_SBOX[a1 ^ k] ^ INV_SBOX[a2 ^ k] == 6]
        good2 = [k for k in range(16) if INV_SBOX[b1 ^ k] ^ INV_SBOX[b2 ^ k] == 6]
        for l1 in good1:
            for l2 in good2:
                count[l1][l2] += 1
    return count


def ranking(count):
    return sorted(((count[a][b], a, b) for a in range(16) for b in range(16)), reverse=True)


def main():
    master = 0b0011_1010_1001_0100_1101_0110_0011_1111
    keys = round_keys(master)
    answer = ((keys[4] >> 8) & 0xF, keys[4] & 0xF)
    rng = random.Random(2)

    print(f"[1] 공격 한 번 해 보기 (정답: L1={answer[0]:X}, L2={answer[1]:X})")
    n = 200
    pairs = make_pairs(n, keys, rng)
    left = sum(passes_filter(*p) for p in pairs)
    print(f"  평문 쌍 {n}개 중 필터를 통과한 쌍: {left}개")
    for c, a, b in ranking(attack(pairs))[:5]:
        mark = "  <- 정답" if (a, b) == answer else ""
        print(f"  L1={a:X} L2={b:X}  {c}표{mark}")

    print("\n[2] 평문 쌍 수에 따른 성공률 (무작위 키로 300번씩, 단독 1등만 성공)")
    for n in (10, 20, 40, 80, 120, 200):
        wins = 0
        for _ in range(300):
            keys = round_keys(rng.getrandbits(32))
            answer = ((keys[4] >> 8) & 0xF, keys[4] & 0xF)
            top = ranking(attack(make_pairs(n, keys, rng)))
            wins += top[0][1:] == answer and top[0][0] > top[1][0]
        print(f"  {n:4d}쌍: {wins / 300:.0%}")


if __name__ == "__main__":
    main()
