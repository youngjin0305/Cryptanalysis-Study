"""7강 실습: AES의 부정 차분과 구별 공격

TODO를 채운 뒤 실행: python3 lesson7_practice.py
풀이는 lesson7_solution.py에 있다.
aes.py가 같은 폴더에 있어야 한다.
"""
import random

from aes import encrypt, random_keys, diagonal, anti_diagonal


def nonzero_positions(keys, trials, rng):
    """첫 바이트만 다른 평문 쌍을 trials번 암호화해, 차분이 한 번이라도 0이 아니었던 위치를 모은다."""
    seen = set()
    for _ in range(trials):
        p1 = [rng.randrange(256) for _ in range(16)]
        p2 = list(p1)
        p2[0] ^= rng.randrange(1, 256)
        # TODO 1: 두 평문을 encrypt로 암호화하고, 두 암호문이 다른 위치를 seen에 넣는다.
        raise NotImplementedError("TODO 1 자리를 채우세요")
    return sorted(seen)


def count_equal_pairs(ciphertexts, positions):
    """암호문 두 개를 고르는 모든 방법 중, positions의 바이트가 모두 같은 쌍의 수"""
    # TODO 2: positions의 바이트만 뽑은 튜플을 만들고, 같은 튜플이 몇 번 나왔는지 센다.
    #         같은 값이 m번 나왔다면 그 안에서 m(m-1)/2쌍이 나온다.
    raise NotImplementedError("TODO 2 자리를 채우세요")


def make_diagonal_texts(n, rng):
    """첫 번째 대각선 4바이트만 서로 다르고 나머지 12바이트는 같은 평문 n개"""
    base = [rng.randrange(256) for _ in range(16)]
    texts, used = [], set()
    while len(texts) < n:
        vals = tuple(rng.randrange(256) for _ in range(4))
        if vals in used:
            continue
        used.add(vals)
        p = list(base)
        for i, v in zip(diagonal(0), vals):
            p[i] = v
        texts.append(p)
    return texts


def looks_like_aes(oracle, rng, n=50):
    """3라운드 구별 공격: AES라고 판단하면 True"""
    # TODO 3: make_diagonal_texts로 평문 n개를 만들어 oracle로 암호화한다.
    #         두 번째 반대각선(anti_diagonal(1))이 같은 쌍이 2개 이상이면 AES로 본다.
    raise NotImplementedError("TODO 3 자리를 채우세요")


def random_permutation(rng):
    """처음 보는 입력마다 새 무작위 값을 돌려주는 함수 (무작위 치환을 흉내 낸다)"""
    table = {}

    def oracle(p):
        key = bytes(p)
        if key not in table:
            table[key] = [rng.randrange(256) for _ in range(16)]
        return table[key]
    return oracle


def main():
    rng = random.Random(7)
    print("[1] 2라운드: 첫 바이트만 다를 때 차분이 생길 수 있는 위치")
    keys = random_keys(2, rng)
    print("    실험 결과:", nonzero_positions(keys, 200, rng))
    print("    첫 번째 반대각선:", sorted(anti_diagonal(0)))

    print("[2] 3라운드: 대각선 하나만 다른 평문 쌍에서 두 번째 반대각선이 같을 확률")
    keys = random_keys(3, rng)
    hit = total = 0
    for _ in range(40):
        cs = [encrypt(p, keys) for p in make_diagonal_texts(200, rng)]
        hit += count_equal_pairs(cs, anti_diagonal(1))
        total += 200 * 199 // 2
    print(f"    {hit} / {total} = 2^{__import__('math').log2(hit / total):.2f}  (예상 2^-8)")

    print("[3] 구별 공격 100번씩")
    aes_ok = sum(looks_like_aes(lambda p, k=random_keys(3, rng): encrypt(p, k), rng) for _ in range(100))
    rand_ok = sum(not looks_like_aes(random_permutation(rng), rng) for _ in range(100))
    print(f"    AES를 AES라고 맞힘: {aes_ok}/100, 무작위 치환을 무작위라고 맞힘: {rand_ok}/100")


if __name__ == "__main__":
    main()
