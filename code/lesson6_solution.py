"""6강 풀이: Toy Cipher의 부정 차분 공격

실행: python3 lesson6_solution.py
"""
import random

SBOX = [0x6, 0x4, 0xC, 0x5, 0x0, 0x7, 0x2, 0xE,
        0x1, 0xF, 0x3, 0xD, 0x8, 0xA, 0x9, 0xB]
INV_SBOX = [SBOX.index(v) for v in range(16)]
SHIFTS = (12, 8, 4, 0)          # 왼쪽부터 1, 2, 3, 4번 니블


def sub(state):
    return sum(SBOX[(state >> s) & 0xF] << s for s in SHIFTS)


def perm(state):
    """비트 치환 P. 두 번 적용하면 원래대로 돌아오므로 역함수이기도 하다."""
    out = 0
    for i in range(4):
        for j in range(4):
            out |= ((state >> (15 - (4 * i + j))) & 1) << (15 - (4 * j + i))
    return out


def encrypt(x, keys):
    """len(keys) - 1 라운드. 마지막 라운드에도 P가 있다."""
    for k in keys[:-1]:
        x = perm(sub(x ^ k))
    return x ^ keys[-1]


def spread(mask):
    """차분이 0이 아닐 수 있는 비트를 1로 적은 16비트 mask를 한 라운드 진행한다.

    예: mask 0020 -> 2022, 비트로 적으면 (0000,0000,0010,0000) -> (00*0,0000,00*0,00*0)
    """
    out = 0
    for s in SHIFTS:
        m = (mask >> s) & 0xF
        for d in range(1, 16):
            if d & ~m:
                continue
            for x in range(16):
                out |= (SBOX[x] ^ SBOX[x ^ d]) << s
    return perm(out)


def last_key_candidates(cipher_pairs):
    """마지막 키를 P로 되돌린 값의 니블별 후보 집합 4개

    P가 선형이므로 perm(c ^ k) = perm(c) ^ perm(k)이고, perm(k)의 니블을 하나씩 추측할 수 있다.
    """
    sets = [set(range(16)) for _ in range(4)]
    for c1, c2 in cipher_pairs:
        v1, v2 = perm(c1), perm(c2)
        for n, s in enumerate(SHIFTS):
            a, b = (v1 >> s) & 0xF, (v2 >> s) & 0xF
            sets[n] = {k for k in sets[n] if (INV_SBOX[a ^ k] ^ INV_SBOX[b ^ k]) & 4 == 0}
    return sets


def attack_five_rounds(structures):
    """structures: 3번 니블만 0부터 F까지 바꾼 평문 16개의 암호문 목록들

    돌려줄 값 = [(K0의 3번 니블 후보, K5 쪽 니블별 후보 집합 4개), ...]
    """
    result = []
    for k0 in range(16):
        pairs = []
        for texts in structures:
            for x in range(16):
                y = INV_SBOX[SBOX[x ^ k0] ^ 2] ^ k0
                if x < y:
                    pairs.append((texts[x], texts[y]))
        sets = last_key_candidates(pairs)
        if all(sets):
            result.append((k0, sets))
    return result


def nibbles(value):
    return [(value >> s) & 0xF for s in SHIFTS]


def main():
    print("[1] 차분이 퍼지는 모양 (0이 아닐 수 있는 비트)")
    mask = 0x0020
    for r in range(1, 5):
        mask = spread(mask)
        print(f"    {r}라운드 뒤: " + " ".join(f"{n:04b}".replace("1", "*") for n in nibbles(mask)))

    rng = random.Random(6)
    print("[2] 4라운드 공격: K4 복구")
    keys = [rng.getrandbits(16) for _ in range(5)]
    pairs = []
    for n in range(1, 17):
        x = rng.getrandbits(16)
        pairs.append((encrypt(x, keys), encrypt(x ^ 0x0020, keys)))
        if n in (1, 2, 4, 8, 16):
            print(f"    평문 쌍 {n:2d}개: 니블별 남은 후보 수", [len(s) for s in last_key_candidates(pairs)])
    print("    정답이 남아 있는가:",
          all(k in s for k, s in zip(nibbles(perm(keys[4])), last_key_candidates(pairs))))

    print("[3] 5라운드 공격: K0의 3번 니블과 K5 복구")
    keys = [rng.getrandbits(16) for _ in range(6)]
    structures = []
    for n in range(1, 5):
        base = rng.getrandbits(16) & 0xFF0F
        structures.append([encrypt(base | v << 4, keys) for v in range(16)])
        left = attack_five_rounds(structures)
        print(f"    평문 {16 * n}개: 남은 K0 후보 {[f'{k:X}' for k, _ in left]},",
              "니블별 K5 후보 수", [[len(s) for s in sets] for _, sets in left][:3])
    print(f"    정답 K0의 3번 니블: {nibbles(keys[0])[2]:X}")


if __name__ == "__main__":
    main()
