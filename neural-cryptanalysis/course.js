/* 신경망 암호 분석 분야. 새 강의를 쓰면 course에 추가하고 lessons/에 HTML, js/에 lessonN.js를 넣는다. */
SUBJECTS['neural-cryptanalysis'] = {
  name: '신경망 암호 분석', desc: '신경망 구별자로 SPECK을 공격하는 방법을 직접 만들어 보고, 2019년부터의 연구 흐름과 남은 문제를 정리합니다.',
  prefix: 'n', // 문제 id의 첫 글자. 분야마다 달라야 한다
  course: [
    {
      no: 1, title: '구별 문제를 학습 문제로', goal: '구별자를 이진 분류기로 바꾸고 학습 원리를 이해한다', file: '01-learning.html',
      sections: [['why', '왜 신경망인가'], ['dist', '구별자와 우위'], ['classify', '이진 분류와 시그모이드'], ['loss', '손실과 경사하강법'], ['hidden', '은닉층이 필요한 이유'], ['split', '학습, 검증, 시험 데이터'], ['practice', '연습 문제']],
      problems: ['n1-adv', 'n1-sig', 'n1-loss', 'n1-xor', 'n1-1', 'n1-2', 'n1-code'],
    },
    {
      no: 2, title: 'SPECK과 ARX의 차분', goal: 'SPECK-32/64에서 차분이 퍼지는 확률을 계산한다', file: '02-speck.html',
      sections: [['cipher', 'SPECK-32/64'], ['add', '모듈러 덧셈의 차분'], ['first', '입력 차분 (0040, 0000)'], ['free', '첫 라운드는 키와 무관하다'], ['cd', '앞에 붙이는 고전적 차분'], ['practice', '연습 문제']],
      problems: ['n2-round', 'n2-add', 'n2-msb', 'n2-path', 'n2-cd', 'n2-1', 'n2-code'],
    },
    {
      no: 3, title: '신경망 구별자 만들기', goal: '데이터, 신경망, 학습 과정을 직접 구성한다', file: '03-distinguisher.html',
      sections: [['data', '차분 데이터셋'], ['input', '입력 표현'], ['net', '신경망 구조'], ['train', '학습 설정'], ['result', 'DDT 구별자와 비교'], ['practice', '연습 문제']],
      problems: ['n3-data', 'n3-width1', 'n3-params', 'n3-ddt', 'n3-1', 'n3-2', 'n3-code'],
    },
    {
      no: 4, title: '평가와 해석', goal: '정확도를 믿을 수 있게 재고, 신경망이 무엇을 보는지 설명한다', file: '04-evaluation.html',
      sections: [['metric', '정확도, TPR, TNR'], ['error', '오차 범위와 유의성'], ['combine', '여러 쌍의 점수 합치기'], ['realdiff', 'Real differences 실험'], ['what', '신경망이 배운 것'], ['multi', '여러 쌍을 한 번에 넣으면'], ['practice', '연습 문제']],
      problems: ['n4-tpr', 'n4-err', 'n4-combine', 'n4-real', 'n4-1', 'n4-2', 'n4-code'],
    },
    {
      no: 5, title: '키 복구: 기본 공격', goal: '구별자로 마지막 라운드 키를 찾고 공격 라운드를 늘린다', file: '05-key-recovery.html',
      sections: [['idea', '구별자로 키 후보 점수 매기기'], ['profile', '틀린 키 응답'], ['frame', '1 + s + r + 1 구성'], ['neutral', '중립 비트와 structure'], ['basic', '기본 공격 알고리즘'], ['success', '성공 확률과 비용'], ['practice', '연습 문제']],
      problems: ['n5-score', 'n5-frame', 'n5-struct', 'n5-succ', 'n5-cost', 'n5-1', 'n5-code'],
    },
    {
      no: 6, title: '적응형 탐색으로 계산 줄이기', goal: 'UCB와 BayesianKeySearch로 시험할 structure와 키를 고른다', file: '06-improved.html',
      sections: [['waste', '계산이 어디서 낭비되나'], ['bandit', '다중 슬롯머신 문제'], ['ucb', 'UCB로 structure 고르기'], ['bayes', 'BayesianKeySearch'], ['verify', 'VerifierSearch'], ['result', '개선된 공격의 성능'], ['practice', '연습 문제']],
      problems: ['n6-ucb', 'n6-ucb2', 'n6-lambda', 'n6-verify', 'n6-1', 'n6-2', 'n6-code'],
    },
    {
      no: 7, title: '발전 흐름과 현재 수준', goal: '2019년 이후의 연구를 흐름으로 묶고 어디까지 왔는지 안다', file: '07-progress.html',
      sections: [['before', '2019년 이전'], ['timeline', '연구의 흐름'], ['stronger', '구별자를 강하게'], ['explain', '무엇을 배웠는지 설명하기'], ['attack', '공격 라운드 늘리기'], ['beyond', '다른 분석과 이론'], ['now', '지금 어디까지 왔나'], ['practice', '연습 문제']],
      problems: ['n7-order', 'n7-best', 'n7-gap', 'n7-1', 'n7-2', 'n7-3'],
    },
    {
      no: 8, title: '연구 주제와 논문 쓰기', goal: '믿을 수 있는 실험을 설계하고 첫 연구 주제를 정한다', file: '08-research.html',
      sections: [['pitfall', '자주 나오는 실수'], ['design', '실험 설계'], ['open', '열린 문제'], ['topics', '첫 연구 주제 후보'], ['paper', '논문의 뼈대'], ['plan', '공부와 연구 계획'], ['practice', '연습 문제']],
      problems: ['n8-pit', 'n8-sig', 'n8-fair', 'n8-1', 'n8-2', 'n8-code'],
    },
  ],

  /* 본문에서 점선 밑줄로 표시하는 용어의 뜻 */
  terms: {
    distinguisher: ['구별자(distinguisher)', '주어진 데이터가 실제 암호에서 왔는지 무작위에서 왔는지 판정하는 알고리즘.'],
    advantage: ['우위(advantage)', '구별자가 암호일 때 1이라고 답할 확률과 무작위일 때 1이라고 답할 확률의 차이.'],
    sigmoid: ['시그모이드', 'σ(z) = 1 / (1 + e⁻ᶻ). 실수 z를 0과 1 사이의 값으로 바꾼다.'],
    logit: ['로그 오즈(log-odds, logit)', 'log(Z / (1 − Z)). 확률 Z를 −∞부터 +∞까지의 점수로 바꾼 값. 0.5이면 0.'],
    loss: ['손실 함수', '모델의 예측이 정답과 얼마나 다른지 나타내는 수. 학습은 이 값을 줄이는 과정이다.'],
    gd: ['경사하강법', '손실을 가중치로 미분한 방향의 반대쪽으로 가중치를 조금씩 옮기는 방법.'],
    overfit: ['과적합', '학습 데이터에만 맞춰져 새 데이터에서는 성능이 떨어지는 상태.'],
    arx: ['ARX', '모듈러 덧셈(Addition), 회전(Rotation), XOR만으로 만든 암호 구조.'],
    modadd: ['모듈러 덧셈 ⊞', '2¹⁶으로 나눈 나머지를 남기는 덧셈. 넘친 올림수는 버린다.'],
    carry: ['올림수(carry)', '덧셈에서 한 자리의 합이 2 이상일 때 윗자리로 넘어가는 1.'],
    cd: ['고전적 차분(CD)', '신경망 앞에 붙이는 확률적 차분. 평문 차분을 구별자의 입력 차분으로 보낸다.'],
    neutral: ['중립 비트(neutral bit)', '두 평문에서 함께 뒤집어도 차분 성립 여부가 (거의) 바뀌지 않는 비트.'],
    structure: ['structure', '한 쌍에서 중립 비트를 뒤집어 만든 평문 쌍 묶음. 함께 차분을 만족하거나 함께 만족하지 않는다.'],
    profile: ['틀린 키 응답(wrong key response profile)', '실제 키와 δ만큼 다른 키로 되돌렸을 때 구별자 출력의 평균과 표준편차.'],
    resnet: ['잔차 연결(residual connection)', '블록의 입력을 출력에 그대로 더하는 연결. 깊은 신경망도 잘 학습된다.'],
    ddt: ['DDT 구별자', '모든 출력 차분의 확률을 계산해 두고 그 확률로 판정하는 구별자. 차분만 보는 구별자 중 가장 좋다.'],
    tpr: ['TPR, TNR', 'TPR은 Real을 Real이라고 맞힌 비율, TNR은 Random을 Random이라고 맞힌 비율.'],
    bandit: ['다중 슬롯머신 문제(multi-armed bandit)', '보상 확률을 모르는 여러 선택지 중 무엇을 고를지 반복해서 정하는 문제.'],
    significance: ['통계적 유의성', '관찰한 차이가 우연만으로 나오기 어렵다는 것. 흔히 표준편차의 몇 배인지(z)로 나타낸다.'],
  },
};
