"""3강 풀이: 5라운드 SPECK 신경망 구별자를 처음부터 만든다.

[1] 차분 데이터셋: Real(차분 (0040, 0000)인 평문 쌍) / Random(무작위 평문 쌍)
[2] Gohr 방식 신경망: 폭 1 합성곱 → 잔차 블록 → 완전연결층
[3] 학습과 검증
[4] 입력을 암호문 차분 C ⊕ C′ 하나로 줄이면 정확도가 어떻게 되나
실행: python3 lesson3_solution.py   (numpy, torch, speck.py 필요. CPU에서 2분쯤)
"""
import numpy as np
import torch
import torch.nn as nn

from speck import encrypt, expand_key, random_keys, to_bits

ROUNDS = 5
DIFF = (0x0040, 0x0000)


def make_data(n, rng, diff_only=False):
    y = rng.integers(0, 2, n).astype(np.float32)          # 레이블을 반반 섞는다
    ks = expand_key(random_keys(n, rng), ROUNDS)         # 쌍마다 새 키
    p0l = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p0r = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p1l, p1r = p0l ^ DIFF[0], p0r ^ DIFF[1]
    fake = y == 0                                         # Random은 두 번째 평문을 새로 뽑는다
    p1l[fake] = rng.integers(0, 1 << 16, fake.sum(), dtype=np.uint32)
    p1r[fake] = rng.integers(0, 1 << 16, fake.sum(), dtype=np.uint32)
    c0l, c0r = encrypt(p0l, p0r, ks)
    c1l, c1r = encrypt(p1l, p1r, ks)
    if diff_only:
        return to_bits([c0l ^ c1l, c0r ^ c1r]), y          # (n, 2, 16)
    return to_bits([c0l, c0r, c1l, c1r]), y                # (n, 4, 16)


class Residual(nn.Module):
    def __init__(self, ch=32):
        super().__init__()
        self.f = nn.Sequential(nn.Conv1d(ch, ch, 3, padding=1), nn.BatchNorm1d(ch), nn.ReLU(),
                               nn.Conv1d(ch, ch, 3, padding=1), nn.BatchNorm1d(ch), nn.ReLU())

    def forward(self, x):
        return x + self.f(x)                               # 건너뛰는 연결(skip connection)


def build_net(words=4, ch=32, hidden=64):
    return nn.Sequential(
        nn.Conv1d(words, ch, 1), nn.BatchNorm1d(ch), nn.ReLU(),   # 같은 비트 자리의 워드들을 섞는다
        Residual(ch),
        nn.Flatten(),
        nn.Linear(ch * 16, hidden), nn.BatchNorm1d(hidden), nn.ReLU(),
        nn.Linear(hidden, hidden), nn.BatchNorm1d(hidden), nn.ReLU(),
        nn.Linear(hidden, 1), nn.Flatten(0))


def train(net, X, y, Xv, yv, epochs=5, batch=1000):
    X, y, Xv, yv = map(torch.as_tensor, (X, y, Xv, yv))
    opt = torch.optim.Adam(net.parameters(), lr=2e-3, weight_decay=1e-5)
    loss_fn = nn.BCEWithLogitsLoss()
    for e in range(epochs):
        net.train()
        perm = torch.randperm(len(X))
        for i in range(0, len(X), batch):
            b = perm[i:i + batch]
            opt.zero_grad()
            loss = loss_fn(net(X[b]), y[b])
            loss.backward()
            opt.step()
        net.eval()
        with torch.no_grad():
            acc = ((net(Xv) > 0).float() == yv).float().mean().item()
        print(f"  에포크 {e + 1}: 마지막 배치 손실 {loss.item():.4f}, 검증 정확도 {acc:.4f}")
    return acc


def main():
    torch.manual_seed(3)
    rng = np.random.default_rng(3)
    print("[1] 데이터 예시 (첫 3개)")
    X, y = make_data(1_000_000, rng)
    for i in range(3):
        words = [int("".join(str(int(b)) for b in X[i, w]), 2) for w in range(4)]
        print(f"    레이블 {int(y[i])}: C = ({words[0]:04x}, {words[1]:04x}), C′ = ({words[2]:04x}, {words[3]:04x})")
    Xv, yv = make_data(200_000, rng)
    print("[2, 3] 암호문 쌍 전체를 입력으로 학습")
    train(build_net(4), X, y, Xv, yv)
    print("[4] 차분 C ⊕ C′만 입력으로 학습")
    X, y = make_data(1_000_000, rng, diff_only=True)
    Xv, yv = make_data(200_000, rng, diff_only=True)
    train(build_net(2), X, y, Xv, yv)


if __name__ == "__main__":
    main()
