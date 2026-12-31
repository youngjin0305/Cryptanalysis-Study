/* 논문 작성법 분야의 강의 목록과 용어. 새 강의를 쓰면 course에 추가하고 papers/에 HTML을 넣는다. */
(window.SUBJECTS ||= {}).papers = {
  name: '논문 작성법', desc: '좋은 논문을 판단하는 기준을 익히고, 채점하고, 직접 씁니다. 사이버 보안 논문을 예로 듭니다.',
  home: 'papers.html', dir: 'papers/', prefix: 'p', last: 'last-papers',
  course: [
    {
      no: 1, title: '논문 읽는 법', goal: '세 번에 나눠 읽고 핵심을 파악한다', file: '01-reading.html',
      sections: [['why', '읽기부터 시작하는 이유'], ['pass1', '1차: 훑어보기'], ['pass2', '2차: 근거 보기'], ['pass3', '3차: 다시 만들어 보기'], ['survey', '관련 연구 찾기'], ['papers', '연습 논문 세 편'], ['practice', '연습 문제']],
      problems: ['p1-first', 'p1-pass', 'p1-1', 'p1-2'],
    },
    {
      no: 2, title: '주장 세우기', goal: '반박할 수 있는 한 문장을 쓴다', file: '02-claim.html',
      sections: [['arguable', '주장은 반박할 수 있어야 한다'], ['weak', '약한 주장의 네 가지 유형'], ['rewrite', '약한 주장을 고치는 법'], ['stakes', '그래서 왜 중요한가'], ['write', '내 주장 써 보기'], ['practice', '연습 문제']],
      problems: ['p2-arguable', 'p2-type', 'p2-1', 'p2-2', 'p2-3'],
    },
    {
      no: 3, title: '논문의 구조, 초록과 서론', goal: '절마다 맡은 질문에 답하게 한다', file: '03-structure.html',
      sections: [['sections', '절마다 맡은 질문'], ['abstract', '초록의 여섯 요소'], ['intro', '서론의 네 질문'], ['cars', '서론의 흐름: CARS 모델'], ['ending', '논의와 결론'], ['practice', '연습 문제']],
      problems: ['p3-where', 'p3-abs', 'p3-cars', 'p3-1', 'p3-2', 'p3-3'],
    },
    {
      no: 4, title: '문단과 문장', goal: '독자가 막히지 않는 문단을 쓴다', file: '04-paragraph.html',
      sections: [['paragraph', '한 문단에 한 요점'], ['counter', '반론 다루기'], ['sentence', '아는 것에서 새것으로'], ['word', '정확한 말 쓰기'], ['outline', '역개요로 고치기'], ['practice', '연습 문제']],
      problems: ['p4-topic', 'p4-counter', 'p4-1', 'p4-2', 'p4-3'],
    },
    {
      no: 5, title: '보안 논문의 기준', goal: '심사자가 더 보는 것을 안다', file: '05-security.html',
      sections: [['venue', '학회가 보는 것'], ['threat', '위협 모델'], ['crypto', '암호학'], ['forensics', '디지털포렌식'], ['ai', 'AI 보안의 열 가지 함정'], ['practice', '연습 문제']],
      problems: ['p5-threat', 'p5-snoop', 'p5-base', 'p5-1', 'p5-2', 'p5-3'],
    },
    {
      no: 6, title: '논문 채점하고 심사평 쓰기', goal: '근거를 대며 논문을 평가한다', file: '06-review.html',
      sections: [['how', '채점하는 법'], ['rubric', '채점표'], ['review', '심사평 쓰기'], ['practice', '연습 문제']],
      problems: ['p6-score', 'p6-weak', 'p6-1', 'p6-2'],
    },
    {
      no: 7, title: '직접 쓰기와 12주 계획', goal: '계획하고, 쓰고, 고친다', file: '07-writing.html',
      sections: [['order', '쓰기 전에 정할 것'], ['draft', '쓰는 순서'], ['revise', '고쳐 쓰기'], ['plan', '12주 계획'], ['sources', '먼저 읽을 자료'], ['practice', '연습 문제']],
      problems: ['p7-order', 'p7-1', 'p7-2'],
    },
  ],
  terms: {
    thesis: ['논지(thesis)', '글 전체가 뒷받침하는 핵심 주장.'],
    contribution: ['기여(contribution)', '이 논문이 새로 보탠 것. 새로운 사실, 방법, 측정, 증명 등이다.'],
    gap: ['빈틈(gap)', '기존 연구가 아직 답하지 못한 질문이나 풀지 못한 문제.'],
    reverse: ['역개요(reverse outline)', '다 쓴 글에서 문단마다 요점을 한 줄씩 뽑아 만든 개요.'],
    threat: ['위협 모델(threat model)', '공격자의 목표, 지식, 능력을 정한 것. 안전하다는 주장은 이 안에서만 성립한다.'],
    snooping: ['데이터 스누핑(data snooping)', '실제로는 얻을 수 없는 정보, 예를 들어 시험 데이터나 미래의 데이터가 학습에 섞이는 것.'],
    baseline: ['비교 대상(baseline)', '제안한 방법이 나아졌는지 보려고 함께 평가하는 기존 방법이나 단순한 방법.'],
    baserate: ['기저율(base rate)', '전체에서 찾으려는 것이 차지하는 비율. 악성 파일이 1,000개 중 1개면 0.1%.'],
    adaptive: ['적응형 공격(adaptive attack)', '방어 방식을 알고 그에 맞춰 바꾼 공격.'],
  },
};
