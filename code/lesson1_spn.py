"""1강 실습: 4라운드 SPN의 DDT와 차분 경로 확률 확인하기 (강의자료 1번 PDF, p.10-34)

실행: python3 lesson1_spn.py      (파이썬 기본 기능만 사용, 추가 설치 없음)
"""
import random

SBOX = [0xE, 0x4, 0xD, 0x1, 0x2, 0xF, 0xB, 0x8,
        0x3, 0xA, 0x6, 0xC, 0x5, 0x9, 0x0, 0x7]


def ddt(sbox):
    """table[a][b] = S(x) ^ S(x ^ a) == b 를 만족하는 x의 개수"""
    table = [[0] * 16 for _ in range(16)]
    for a in range(16):
        for x in range(16):
            table[a][sbox[x] ^ sbox[x ^ a]] += 1
    return table


def sub(state):
    """16비트 상태를 4비트씩 나누어 S-box 4개를 통과시킨다."""
    return sum(SBOX[(state >> s) & 0xF] << s for s in (12, 8, 4, 0))


def perm(state):
    """비트 치환: i번째 S-box의 j번째 출력 비트 -> j번째 S-box의 i번째 입력 비트"""
    out = 0
    for i in range(4):
        for j in range(4):
            bit = (state >> (15 - (4 * i + j))) & 1
            out |= bit << (15 - (4 * j + i))
    return out


def round_keys(master):
    """32비트 마스터키에서 4비트씩 밀어 가며 16비트 라운드 키 5개를 꺼낸다."""
    return [(master >> (16 - 4 * r)) & 0xFFFF for r in range(5)]


def state_before_last_sbox(x, keys):
    """3라운드를 지나고 K4까지 더한 값 u4 (마지막 S-box 직전)"""
    for r in range(3):
        x = perm(sub(x ^ keys[r]))
    return x ^ keys[3]


def main():
    print("[1] DDT  (행 = 입력 차분, 열 = 출력 차분)")
    table = ddt(SBOX)
    print("     " + " ".join(f"{b:2X}" for b in range(16)))
    for a, row in enumerate(table):
        print(f"  {a:X}: " + " ".join(f"{n:2d}" for n in row))

    print("\n[2] 차분 경로를 한 라운드씩 따라가기")
    diff, prob = 0x0B00, 1.0
    choice = {0x0: 0x0, 0xB: 0x2, 0x4: 0x6, 0x2: 0x5}   # 각 입력 차분에서 고른 출력 차분
    for r in range(1, 4):
        after_s = 0
        for s in (12, 8, 4, 0):
            a = (diff >> s) & 0xF
            after_s |= choice[a] << s
            prob *= table[a][choice[a]] / 16
        nxt = perm(after_s)
        print(f"  {r}라운드: {diff:04X} -S-> {after_s:04X} -P-> {nxt:04X}   누적 확률 {prob:.6f}")
        diff = nxt

    print("\n[3] 실제로 암호화해서 세어 보기 (입력 차분 0B00, 목표 차분 0606)")
    rng = random.Random(1)
    trials = 200_000
    hits = 0
    for _ in range(trials):
        keys = [rng.getrandbits(16) for _ in range(5)]    # 경로 확률 가정에 맞춘 독립 라운드 키
        x = rng.getrandbits(16)
        d = state_before_last_sbox(x, keys) ^ state_before_last_sbox(x ^ 0x0B00, keys)
        hits += d == 0x0606
    print(f"  경로 확률(계산)  27/1024 = {27 / 1024:.5f}")
    print(f"  차분 확률(실험)  {hits}/{trials} = {hits / trials:.5f}")
    print(f"  무작위라면       1/65536 = {1 / 65536:.5f}")


if __name__ == "__main__":
    main()
