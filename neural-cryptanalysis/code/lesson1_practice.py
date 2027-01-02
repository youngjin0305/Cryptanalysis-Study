"""1강 실습: 로지스틱 회귀와 은닉층 하나짜리 신경망을 numpy로 직접 학습한다.

과제: 4비트 입력 x에서 두 비트의 XOR(x0 ⊕ x1)을 맞힌다.
선형 모델은 XOR을 표현할 수 없고, 은닉층이 있으면 배울 수 있다는 것을 확인한다.
실행: python3 lesson1_practice.py   (numpy만 필요)

풀이는 lesson1_solution.py에 있다.
"""
import numpy as np


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


def bce(p, y):
    """이진 교차 엔트로피. 정답 확률에 로그를 씌운 값의 평균에 마이너스"""
    p = np.clip(p, 1e-7, 1 - 1e-7)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


def make_data(n, rng):
    X = rng.integers(0, 2, (n, 4)).astype(float)
    y = (X[:, 0].astype(int) ^ X[:, 1].astype(int)).astype(float)
    return X, y


def train_logistic(X, y, lr=0.5, steps=2000):
    w, b = np.zeros(X.shape[1]), 0.0
    for _ in range(steps):
        # TODO 1: p = sigmoid(X @ w + b)를 구하고, g = p − y로 w와 b를 한 걸음 옮긴다.
        #         w의 기울기는 X.T @ g / len(y), b의 기울기는 g의 평균이다.
        raise NotImplementedError("TODO 1")
    return lambda Z: sigmoid(Z @ w + b)


def train_mlp(X, y, hidden=8, lr=0.5, steps=4000, seed=1):
    rng = np.random.default_rng(seed)
    W1 = rng.normal(0, 1, (X.shape[1], hidden)); b1 = np.zeros(hidden)
    w2 = rng.normal(0, 1, hidden); b2 = 0.0
    for _ in range(steps):
        # 앞으로 계산
        h_pre = X @ W1 + b1
        h = np.maximum(h_pre, 0)        # ReLU
        p = sigmoid(h @ w2 + b2)
        # 뒤로 미분(역전파). 연쇄 법칙을 한 층씩 적용한다
        g = (p - y) / len(y)
        # TODO 2: 연쇄 법칙으로 gw2, gb2, gW1, gb1을 구한다.
        #         gw2 = h.T @ g, gb2 = g.sum()
        #         은닉층으로 돌아온 기울기 gh = np.outer(g, w2)에 ReLU의 미분 (h_pre > 0)을 곱한다.
        raise NotImplementedError("TODO 2")
        W1 -= lr * gW1; b1 -= lr * gb1; w2 -= lr * gw2; b2 -= lr * gb2
    return lambda Z: sigmoid(np.maximum(Z @ W1 + b1, 0) @ w2 + b2)


def main():
    rng = np.random.default_rng(1)
    X, y = make_data(2000, rng)         # 학습 데이터
    Xt, yt = make_data(2000, rng)       # 시험 데이터. 학습에 쓰지 않는다
    for name, model in [("로지스틱 회귀", train_logistic(X, y)), ("은닉층 8개 신경망", train_mlp(X, y))]:
        p = model(Xt)
        print(f"{name}: 시험 정확도 {np.mean((p > 0.5) == yt):.3f}, 손실 {bce(p, yt):.3f}")
    print("무작위로 찍으면 정확도 0.5, 손실 ln 2 =", round(np.log(2), 3))


if __name__ == "__main__":
    main()
