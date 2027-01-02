"""6강과 9강이 쓰는 실험 대상: 5라운드 SPECK-32/64 신경망 구별자(Gohr 방식, 잔차 블록 1개).

신경망 암호 분석 분야 3강에서 만든 것과 같은 구조다. 처음 부르면 학습해서 nd5.pt로 저장한다.
필요한 것: pip install numpy torch
"""
import os

import numpy as np
import torch
import torch.nn as nn

from speck import encrypt, expand_key, random_keys, to_bits

DIFF = (0x0040, 0x0000)
HERE = os.path.dirname(os.path.abspath(__file__))


def make_data(n, rounds, rng):
    """레이블이 반반인 데이터 n개. 1이면 차분이 DIFF인 평문 쌍, 0이면 무작위 평문 쌍의 암호문"""
    y = rng.integers(0, 2, n).astype(np.float32)
    ks = expand_key(random_keys(n, rng), rounds)
    p0l = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p0r = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p1l, p1r = p0l ^ DIFF[0], p0r ^ DIFF[1]
    fake = y == 0
    p1l[fake] = rng.integers(0, 1 << 16, fake.sum(), dtype=np.uint32)
    p1r[fake] = rng.integers(0, 1 << 16, fake.sum(), dtype=np.uint32)
    c0l, c0r = encrypt(p0l, p0r, ks)
    c1l, c1r = encrypt(p1l, p1r, ks)
    return torch.as_tensor(to_bits([c0l, c0r, c1l, c1r])), torch.as_tensor(y)


class Residual(nn.Module):
    def __init__(self, ch=32):
        super().__init__()
        self.f = nn.Sequential(nn.Conv1d(ch, ch, 3, padding=1), nn.BatchNorm1d(ch), nn.ReLU(),
                               nn.Conv1d(ch, ch, 3, padding=1), nn.BatchNorm1d(ch), nn.ReLU())

    def forward(self, x):
        return x + self.f(x)


def gohr_net(ch=32, hidden=64):
    return nn.Sequential(
        nn.Conv1d(4, ch, 1), nn.BatchNorm1d(ch), nn.ReLU(), Residual(ch),
        nn.Flatten(), nn.Linear(ch * 16, hidden), nn.BatchNorm1d(hidden), nn.ReLU(),
        nn.Linear(hidden, hidden), nn.BatchNorm1d(hidden), nn.ReLU(), nn.Linear(hidden, 1), nn.Flatten(0))


def fit(net, X, y, epochs, lr=2e-3, batch=1000, log=print):
    opt = torch.optim.Adam(net.parameters(), lr=lr, weight_decay=1e-5)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, epochs * (len(X) // batch))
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
            sched.step()
        log(f"    에포크 {e + 1}: 마지막 배치 손실 {loss.item():.4f}")
    return net


@torch.no_grad()
def accuracy(net, X, y):
    net.eval()
    return float(((net(X) > 0).float() == y).float().mean())


def load(rounds=5, n_train=1_000_000, epochs=5, seed=0):
    """nd{rounds}.pt가 있으면 불러오고, 없으면 학습해 저장한다. CPU에서 1~2분"""
    path = os.path.join(HERE, f"nd{rounds}.pt")
    net = gohr_net()
    if os.path.exists(path):
        net.load_state_dict(torch.load(path))
    else:
        print(f"  {rounds}라운드 구별자를 학습합니다 (CPU에서 1~2분).")
        torch.manual_seed(seed)
        X, y = make_data(n_train, rounds, np.random.default_rng(seed))
        fit(net, X, y, epochs)
        torch.save(net.state_dict(), path)
    return net.eval()
