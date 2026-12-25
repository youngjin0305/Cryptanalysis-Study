"""3강 실습: AES의 분기수와 최소 활성 S-box 개수 (강의자료 1번 PDF, p.49-53)

TODO를 채운 뒤 실행: python3 lesson3_practice.py
풀이는 lesson3_solution.py에 있다.
"""
INF = 10 ** 9


# ---------- 준비된 함수: GF(2^8) 곱셈과 AES S-box ----------
def gmul(a, b):
    """GF(2^8)의 곱셈. 덧셈은 XOR이고, 8비트를 넘치면 0x11B를 XOR한다."""
    r = 0
    while b:
        if b & 1:
            r ^= a
        a <<= 1
        if a & 0x100:
            a ^= 0x11B
        b >>= 1
    return r


def make_sbox():
    box = []
    for x in range(256):
        inv = next((y for y in range(1, 256) if gmul(x, y) == 1), 0)
        v = 0x63
        for i in range(5):
            v ^= ((inv << i) | (inv >> (8 - i))) & 0xFF
        box.append(v)
    return box


MIX = [[2, 3, 1, 1],
       [1, 2, 3, 1],
       [1, 1, 2, 3],
       [3, 1, 1, 2]]


def weight(values):
    """0이 아닌 칸의 개수"""
    return sum(v != 0 for v in values)


# ---------- 직접 채울 부분 ----------
def mix_column(col):
    """4바이트 열에 MIX 행렬을 곱한다. 원소끼리의 곱은 gmul, 합은 XOR이다."""
    # TODO 1: 행렬과 벡터의 곱을 구현한다. [0x6A, 0, 0, 0]을 넣으면 [D4, 6A, 6A, BE]가 나와야 한다.
    raise NotImplementedError("TODO 1 자리를 채우세요")


def next_round(cost):
    """한 라운드 진행하는 DP.

    상태는 활성 바이트의 위치를 나타내는 16비트 정수다. r행 c열의 바이트는 비트 (r + 4*c).
    cost[p] = S-box 입력의 활성 패턴이 p가 되기까지 이미 지나온 활성 S-box의 최소 개수
    돌려줄 값 = 다음 라운드 S-box 입력 패턴에 대한 같은 표
    """
    # TODO 2: (1) 현재 패턴 p의 활성 개수를 비용에 더한다.
    #         (2) ShiftRows: r행 c열은 r행 (c - r) % 4열로 간다.
    #         (3) MixColumns: 열마다 입력 활성 수 + 출력 활성 수 >= 5 이거나 둘 다 0이어야 한다.
    #         네 열은 서로 독립이므로 한 열씩 바꾸면 빠르다.
    raise NotImplementedError("TODO 2 자리를 채우세요")


# ---------- 확인 ----------
def main():
    sbox = make_sbox()
    top = max(sum(sbox[x] ^ sbox[x ^ a] == b for x in range(256))
              for a in (0x01, 0x40) for b in range(256))
    print(f"[1] AES S-box의 DDT 최댓값(입력 차분 01, 40): {top}  -> 확률 {top}/256 = 2^-6")

    print("[2] MixColumns([6A,0,0,0]) =", [f"{v:02X}" for v in mix_column([0x6A, 0, 0, 0])])
    best = min(1 + weight(mix_column([x if i == k else 0 for i in range(4)]))
               for k in range(4) for x in range(1, 256))
    print(f"    활성 바이트가 1개인 모든 입력에서 (입력 + 출력) 활성 수의 최솟값: {best}")

    print("[3] 라운드 수에 따른 최소 활성 S-box 개수")
    cost = [INF] + [0] * ((1 << 16) - 1)          # 차분이 0이 아닌 모든 패턴에서 시작
    for rounds in range(1, 5):
        least = min(cost[p] + bin(p).count("1") for p in range(1, 1 << 16))
        print(f"    {rounds}라운드: {least:2d}개  -> 특성 확률은 2^-{6 * least} 이하")
        if rounds < 4:
            cost = next_round(cost)


if __name__ == "__main__":
    main()
