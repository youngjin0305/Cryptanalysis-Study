"""4강 실습: 입출력 차분으로 DES S-box의 키 후보 좁히기 (강의자료 1번 PDF, p.54-94)

TODO를 채운 뒤 실행: python3 lesson4_practice.py
풀이는 lesson4_solution.py에 있다.
des.py를 같은 폴더에 두어야 한다.
"""
import random
from des import sbox, expand, f, p_inverse, six_bits, four_bits


def ddt(i):
    """S_i의 DDT. table[dx][dy], dx는 0부터 63, dy는 0부터 15"""
    # TODO 1: 1강의 DDT와 같다. 입력이 6비트, 출력이 4비트인 점만 다르다.
    raise NotImplementedError("TODO 1 자리를 채우세요")


def key_candidates(i, e1, e2, dy):
    """키를 더하기 전의 두 입력 e1, e2와 출력 차분 dy를 모두 설명하는 6비트 키의 집합"""
    # TODO 2: 후보 키 64개를 모두 넣어 S_i의 출력 차분이 dy가 되는 것만 남긴다.
    raise NotImplementedError("TODO 2 자리를 채우세요")


def recover_round_key(observations):
    """(R, R*, f의 출력 차분) 목록에서 S1부터 S8까지의 키 후보 집합 8개를 구한다."""
    # TODO 3: (1) E로 48비트를 만들고 six_bits로 S_i의 입력을 꺼낸다.
    #         (2) 출력 차분은 p_inverse로 P를 되돌린 뒤 four_bits로 꺼낸다.
    #         (3) 관찰마다 나온 후보 집합을 교집합한다.
    raise NotImplementedError("TODO 3 자리를 채우세요")


def show(values):
    return "{" + ", ".join(f"{v:02X}" for v in sorted(values)) + "}"


def main():
    table = ddt(1)
    print("[1] S1의 DDT에서 입력 차분 34인 행 (p.89)")
    print("   ", {f"{dy:X}": n for dy, n in enumerate(table[0x34]) if n})

    print("[2] 두 관찰로 S1의 키 좁히기 (p.91-94)")
    first = key_candidates(1, 0x01, 0x35, 0xD)
    second = key_candidates(1, 0x21, 0x15, 0x3)
    print("    입력 01, 35 / 출력 차분 D:", show(first))
    print("    입력 21, 15 / 출력 차분 3:", show(second))
    print("    교집합:", show(first & second))

    print("[3] 라운드 키 48비트 전체 복구")
    rng = random.Random(4)
    key = rng.getrandbits(48)
    seen = []
    while True:
        r1, r2 = rng.getrandbits(32), rng.getrandbits(32)
        seen.append((r1, r2, f(r1, key) ^ f(r2, key)))
        sets = recover_round_key(seen)
        print(f"    관찰 {len(seen)}개: S-box별 남은 후보 수", [len(s) for s in sets])
        if all(len(s) == 1 for s in sets):
            break
    found = 0
    for s in sets:
        found = found << 6 | min(s)
    print(f"    찾은 키 {found:012X}, 실제 키 {key:012X}")


if __name__ == "__main__":
    main()
