"""8강 풀이: AES 인테그럴 공격

실행: python3 lesson8_solution.py
aes.py가 같은 폴더에 있어야 한다.
"""
import random

from aes import encrypt, random_keys, INV_SBOX


def lambda_set(rng, active=0):
    """active 위치의 바이트만 0부터 255까지 모두 지나고, 나머지 15바이트는 고정된 평문 256개"""
    base = [rng.randrange(256) for _ in range(16)]
    texts = []
    for v in range(256):
        p = list(base)
        p[active] = v
        texts.append(p)
    return texts


def xor_sum(texts):
    """바이트 위치마다 모든 텍스트를 XOR한 값 16개"""
    out = [0] * 16
    for t in texts:
        for i in range(16):
            out[i] ^= t[i]
    return out


def key_byte_candidates(cipher_sets, i):
    """4라운드 공격: 마지막 라운드 키의 i번째 바이트 후보"""
    result = []
    for k in range(256):
        ok = True
        for cs in cipher_sets:
            acc = 0
            for c in cs:
                acc ^= INV_SBOX[c[i] ^ k]
            if acc:
                ok = False
                break
        if ok:
            result.append(k)
    return result


def recover_last_key(cipher_sets):
    """16바이트 모두의 후보 목록"""
    return [key_byte_candidates(cipher_sets, i) for i in range(16)]


def main():
    rng = random.Random(8)
    print("[1] 3라운드: Λ-set 암호문의 바이트별 XOR 합")
    keys = random_keys(3, rng)
    print("    AES 3라운드:", xor_sum([encrypt(p, keys) for p in lambda_set(rng)]))
    print("    평문 자체  :", xor_sum(lambda_set(rng))[:4], "... (활성 바이트도 0이다)")

    print("[2] 4라운드: 마지막 라운드 키 복구")
    keys = random_keys(4, rng)
    sets = []
    for n in (1, 2, 3):
        sets.append([encrypt(p, keys) for p in lambda_set(rng)])
        cands = recover_last_key(sets)
        print(f"    Λ-set {n}개: 바이트별 후보 수 {[len(c) for c in cands]}")
    ok = all(c == [k] for c, k in zip(cands, keys[4]))
    print("    마지막 라운드 키를 정확히 찾았는가:", ok)


if __name__ == "__main__":
    main()
