/* AI 모델 양자화 분야. 새 강의를 쓰면 course에 추가하고 lessons/에 HTML, js/에 lessonN.js를 넣는다. */
SUBJECTS['ai-quantization'] = {
  name: 'AI 모델 양자화', desc: '신경망의 가중치와 활성값을 적은 비트로 나타내는 방법을 원리부터 익히고, LLM 시대의 기법과 연구 흐름, 보안과 만나는 지점까지 정리합니다.',
  prefix: 'q', // 문제 id의 첫 글자. 분야마다 달라야 한다
  course: [
    {
      no: 1, title: '왜 양자화하는가', goal: '양자화가 줄이는 비용이 무엇인지 수로 계산한다', file: '01-why.html',
      sections: [['cost', '모델이 쓰는 자원'], ['numbers', '컴퓨터가 수를 나타내는 법'], ['memory', '메모리와 전송량'], ['bound', '생성 속도는 메모리가 정한다'], ['energy', '에너지와 칩 면적'], ['what', '무엇을 양자화하나'], ['practice', '연습 문제']],
      problems: ['q1-mem', 'q1-fp', 'q1-tok', 'q1-energy', 'q1-1', 'q1-2', 'q1-code'],
    },
    {
      no: 2, title: '균일 양자화의 원리', goal: 'scale, zero-point, 반올림과 클리핑 오차를 직접 계산한다', file: '02-uniform.html',
      sections: [['map', '실수를 정수 격자에 놓기'], ['sym', '대칭과 비대칭'], ['noise', '반올림 오차의 크기'], ['clip', '클리핑: 범위와 해상도의 교환'], ['int', '정수만으로 행렬곱하기'], ['practice', '연습 문제']],
      problems: ['q2-scale', 'q2-zp', 'q2-noise', 'q2-clip', 'q2-int', 'q2-1', 'q2-code'],
    },
    {
      no: 3, title: '세분도와 이상치', goal: 'scale을 어디까지 나눌지 정하고 이상치 문제를 이해한다', file: '03-granularity.html',
      sections: [['gran', 'scale을 나누는 단위'], ['outlier', 'LLM의 이상치'], ['mixed', 'LLM.int8()의 해법'], ['group', '그룹 양자화와 숨은 비용'], ['dynamic', '정적 양자화와 동적 양자화'], ['practice', '연습 문제']],
      problems: ['q3-chan', 'q3-out', 'q3-bits', 'q3-kv', 'q3-1', 'q3-2', 'q3-code'],
    },
    {
      no: 4, title: '학습 후 양자화: 오차 보상', goal: '층별 재구성 문제를 세우고 GPTQ를 직접 구현한다', file: '04-ptq.html',
      sections: [['layer', '층별 재구성 문제'], ['round', '가장 가까운 값이 최선이 아니다'], ['obs', '2차 근사와 오차 보상'], ['gptq', 'GPTQ'], ['lattice', '격자 문제로 보기'], ['awq', '중요한 가중치 지키기: AWQ'], ['practice', '연습 문제']],
      problems: ['q4-obj', 'q4-round', 'q4-upd', 'q4-order', 'q4-awq', 'q4-1', 'q4-code'],
    },
    {
      no: 5, title: '등가 변환: 스케일과 회전', goal: '출력을 바꾸지 않고 분포를 바꿔 활성값까지 양자화한다', file: '05-transform.html',
      sections: [['idea', '곱해서 1이 되는 변환'], ['smooth', 'SmoothQuant'], ['rotate', '회전으로 이상치 흩기'], ['hadamard', '하다마르 행렬'], ['learn', '회전을 학습하기'], ['practice', '연습 문제']],
      problems: ['q5-eq', 'q5-alpha', 'q5-rot', 'q5-had', 'q5-1', 'q5-2', 'q5-code'],
    },
    {
      no: 6, title: '양자화 인식 학습과 극저비트', goal: 'STE와 LSQ로 양자화를 학습에 넣고, 2비트 이하 모델의 원리를 안다', file: '06-qat.html',
      sections: [['why', 'PTQ의 한계'], ['ste', '미분할 수 없는 반올림: STE'], ['lsq', 'scale도 학습하기: LSQ'], ['ternary', '1.58비트: 삼진 가중치'], ['qlora', '양자화한 채로 미세조정: QLoRA'], ['vq', '벡터 양자화와 코드북'], ['practice', '연습 문제']],
      problems: ['q6-ste', 'q6-lsq', 'q6-tern', 'q6-nf4', 'q6-vq', 'q6-1', 'q6-code'],
    },
    {
      no: 7, title: '수 형식과 시스템', goal: 'FP8, MXFP4, NVFP4와 KV 캐시 양자화를 하드웨어 관점에서 본다', file: '07-formats.html',
      sections: [['fp', '저비트 부동소수점'], ['mx', '블록 스케일 형식: MX와 NVFP4'], ['roof', '속도가 빨라지는 조건'], ['kv', 'KV 캐시 양자화'], ['train', '저비트로 학습하기'], ['practice', '연습 문제']],
      problems: ['q7-e4m3', 'q7-bits', 'q7-roof', 'q7-kv', 'q7-kivi', 'q7-1', 'q7-code'],
    },
    {
      no: 8, title: '발전 흐름과 평가', goal: 'CNN 시대부터 2026년까지의 흐름을 묶고, 결과를 믿을 수 있게 평가한다', file: '08-progress.html',
      sections: [['timeline', '연구의 흐름'], ['branches', '네 갈래로 묶기'], ['eval', '무엇으로 평가하나'], ['pitfall', '자주 나오는 실수'], ['training', '학습이 양자화를 어렵게 한다'], ['now', '지금 어디까지 왔나'], ['practice', '연습 문제']],
      problems: ['q8-order', 'q8-ppl', 'q8-fair', 'q8-train', 'q8-1', 'q8-2'],
    },
    {
      no: 9, title: '보안과 연구 주제', goal: '양자화가 보안과 만나는 지점을 알고 첫 연구 주제를 정한다', file: '09-research.html',
      sections: [['attack', '양자화가 만드는 공격 면'], ['bitflip', '비트 반전 공격'], ['crypto', '암호와 만나는 곳'], ['open', '열린 문제'], ['topics', '첫 연구 주제 후보'], ['plan', '공부와 연구 계획'], ['practice', '연습 문제']],
      problems: ['q9-cond', 'q9-flip', 'q9-nd', 'q9-fhe', 'q9-1', 'q9-code'],
    },
  ],

  /* 본문에서 점선 밑줄로 표시하는 용어의 뜻 */
  terms: {
    quant: ['양자화(quantization)', '연속적이거나 정밀한 값을 정해진 적은 수의 값 중 하나로 바꾸는 것. 신경망에서는 가중치와 활성값을 적은 비트로 나타내는 것을 말한다.'],
    scale: ['scale (배율)', '정수 한 칸이 실수로 얼마인지 나타내는 값 s. 실수 x는 정수 round(x / s)로 바뀐다.'],
    zp: ['zero-point', '실수 0에 대응하는 정수 z. 비대칭 양자화에서 범위를 한쪽으로 옮기는 데 쓴다.'],
    clip: ['클리핑(clipping)', '정해 둔 범위를 벗어난 값을 범위의 끝값으로 잘라 내는 것.'],
    act: ['활성값(activation)', '층에 들어가는 입력이나 층이 내는 출력. 입력에 따라 매번 달라진다.'],
    outlier: ['이상치(outlier)', '다른 값보다 훨씬 큰 값. LLM에서는 특정 채널의 활성값이 수십 배 크게 나타난다.'],
    ptq: ['PTQ', 'Post-Training Quantization. 학습이 끝난 모델을 적은 보정 데이터로 양자화한다. 다시 학습하지 않는다.'],
    qat: ['QAT', 'Quantization-Aware Training. 양자화를 넣은 채로 학습하거나 미세조정해서 모델이 양자화에 적응하게 한다.'],
    calib: ['보정 데이터(calibration data)', 'PTQ에서 활성값 범위나 헤시안을 추정하려고 모델에 넣어 보는 작은 입력 묶음. 보통 수백 개 문장.'],
    hessian: ['헤시안(Hessian)', '손실을 두 번 미분한 행렬. 가중치를 조금 바꿀 때 손실이 얼마나 늘어나는지 알려 준다.'],
    ste: ['STE', 'Straight-Through Estimator. 역전파할 때 반올림을 기울기 1인 함수처럼 취급해 기울기를 그대로 통과시키는 방법.'],
    kv: ['KV 캐시', '트랜스포머가 앞서 처리한 토큰의 키(K)와 값(V)을 저장해 둔 것. 문맥이 길수록 커진다.'],
    fp8: ['FP8', '8비트 부동소수점. 지수 4비트·가수 3비트(E4M3)와 지수 5비트·가수 2비트(E5M2) 두 가지를 주로 쓴다.'],
    mx: ['MX 형식', '원소 32개가 8비트 지수 scale 하나를 함께 쓰는 블록 형식(OCP 규격). MXFP8, MXFP6, MXFP4가 있다.'],
    ppl: ['퍼플렉서티(perplexity)', '언어 모델이 다음 토큰을 얼마나 잘 맞히는지 나타내는 값. 평균 교차 엔트로피의 지수. 낮을수록 좋다.'],
    roofline: ['루프라인(roofline)', '연산 강도(바이트당 연산 수)에 따라 속도가 메모리 대역폭과 연산 능력 중 어느 쪽에 막히는지 보여 주는 모형.'],
    lattice: ['격자(lattice)', '기저 벡터들의 정수 계수 결합으로 만든 점의 집합. 격자 기반 암호의 바탕이 되는 구조.'],
    backdoor: ['백도어', '평소에는 정상으로 동작하다가 특정 조건에서만 공격자가 원하는 행동을 하도록 심어 둔 숨은 기능.'],
  },
};
