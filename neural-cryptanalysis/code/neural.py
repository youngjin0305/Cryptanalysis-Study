"""신경망 구별자의 공용 부품: 데이터 만들기, Gohr 방식 신경망, 학습, 저장된 모델 불러오기.

3강에서 직접 만들어 본 것을 정리해 둔 파일이다. 4강부터는 이 파일을 불러 쓴다.
필요한 것: pip install numpy torch
"""
import os

import numpy as np
import torch
import torch.nn as nn

from speck import encrypt, expand_key, random_keys, to_bits

DIFF = (0x0040, 0x0000)  # Gohr가 쓴 입력 차분
HERE = os.path.dirname(os.path.abspath(__file__))


def make_data(n, rounds, rng, diff=DIFF):
    """레이블이 반반인 데이터 n개. 1이면 차분이 diff인 평문 쌍, 0이면 무작위 평문 쌍의 암호문"""
    y = rng.integers(0, 2, n).astype(np.float32)
    ks = expand_key(random_keys(n, rng), rounds)
    p0l = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p0r = rng.integers(0, 1 << 16, n, dtype=np.uint32)
    p1l, p1r = p0l ^ diff[0], p0r ^ diff[1]
    fake = y == 0
    p1l[fake] = rng.integers(0, 1 << 16, fake.sum(), dtype=np.uint32)
    p1r[fake] = rng.integers(0, 1 << 16, fake.sum(), dtype=np.uint32)
    c0l, c0r = encrypt(p0l, p0r, ks)
    c1l, c1r = encrypt(p1l, p1r, ks)
    return to_bits([c0l, c0r, c1l, c1r]), y


class Residual(nn.Module):
    def __init__(self, ch=32, k=3):
        super().__init__()
        self.f = nn.Sequential(
            nn.Conv1d(ch, ch, k, padding=k // 2), nn.BatchNorm1d(ch), nn.ReLU(),
            nn.Conv1d(ch, ch, k, padding=k // 2), nn.BatchNorm1d(ch), nn.ReLU())

    def forward(self, x):
        return x + self.f(x)


class GohrNet(nn.Module):
    """입력 (배치, 4, 16): 워드 네 개가 채널, 비트 16개가 길이. 출력은 로짓 하나"""

    def __init__(self, depth=1, ch=32, hidden=64):
        super().__init__()
        self.first = nn.Sequential(nn.Conv1d(4, ch, 1), nn.BatchNorm1d(ch), nn.ReLU())
        self.tower = nn.Sequential(*[Residual(ch) for _ in range(depth)])
        self.head = nn.Sequential(
            nn.Flatten(),
            nn.Linear(ch * 16, hidden), nn.BatchNorm1d(hidden), nn.ReLU(),
            nn.Linear(hidden, hidden), nn.BatchNorm1d(hidden), nn.ReLU(),
            nn.Linear(hidden, 1))

    def forward(self, x):
        return self.head(self.tower(self.first(x))).squeeze(1)


def fit(net, X, y, Xv, yv, epochs, log=print):
    """Adam으로 학습하고, 검증 정확도가 가장 높았던 에포크의 가중치를 남긴다"""
    X, y, Xv, yv = (torch.as_tensor(a) for a in (X, y, Xv, yv))
    opt = torch.optim.Adam(net.parameters(), lr=2e-3, weight_decay=1e-5)
    # 학습률을 에포크마다 줄였다가 다시 키운다(cyclic learning rate를 줄인 것)
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda e: [1, .5, .25, .1][e % 4])
    loss_fn = nn.BCEWithLogitsLoss()
    best, best_state = -1, None
    for e in range(epochs):
        net.train()
        perm = torch.randperm(len(X))
        for i in range(0, len(X), 1000):
            b = perm[i:i + 1000]
            opt.zero_grad()
            loss_fn(net(X[b]), y[b]).backward()
            opt.step()
        sched.step()
        acc = accuracy(net, Xv, yv)
        log(f"  에포크 {e + 1}: 검증 정확도 {acc:.4f}")
        if acc > best:
            best, best_state = acc, {k: v.clone() for k, v in net.state_dict().items()}
    net.load_state_dict(best_state)
    return net


def train(rounds, n_train=1_000_000, epochs=5, seed=0, log=print):
    """rounds라운드 구별자를 처음부터 학습한다. 5라운드는 CPU에서 1~2분, 6라운드는 n_train을 늘려야 한다"""
    rng = np.random.default_rng(seed)
    torch.manual_seed(seed)
    X, y = make_data(n_train, rounds, rng)
    Xv, yv = make_data(200_000, rounds, rng)  # 검증용. 학습에 쓰지 않는다
    return fit(GohrNet(), X, y, Xv, yv, epochs, log)


@torch.no_grad()
def predict(net, X, batch=1 << 16):
    """신경망 출력 Z = Pr[Real]. X는 (n, 4, 16) 배열"""
    net.eval()
    X = torch.as_tensor(X)
    return torch.cat([torch.sigmoid(net(X[i:i + batch])) for i in range(0, len(X), batch)]).numpy()


def accuracy(net, X, y):
    return float(((predict(net, X) > 0.5) == (np.asarray(y) == 1)).mean())


def load(rounds, **kw):
    """nd{rounds}.pt가 있으면 불러오고, 없으면 학습해서 저장한다"""
    path = os.path.join(HERE, f"nd{rounds}.pt")
    net = GohrNet()
    if os.path.exists(path):
        net.load_state_dict(torch.load(path))
    else:
        print(f"{rounds}라운드 구별자를 학습합니다. CPU에서 몇 분 걸립니다.")
        net = train(rounds, **kw)
        torch.save(net.state_dict(), path)
    net.eval()
    return net
