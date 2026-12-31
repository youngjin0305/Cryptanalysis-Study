/* 암호 분석 분야의 강의 목록. 새 강의를 쓰면 여기에 file, sections, problems를 채우고 lessons/에 HTML을 추가한다. */
const COURSE = [
  {
    no: 1, title: '차분, DDT, 차분 경로', goal: '경로를 찾고 확률을 계산한다', file: '01-differential.html',
    sections: [['prep', '준비 지식'], ['cancel', '차분을 보면 키가 사라진다'], ['ddt', 'DDT'], ['trail', '차분 경로'], ['confuse', '헷갈리기 쉬운 곳'], ['practice', '연습 문제']],
    problems: ['l1-xor', 'l1-active', 'l1-1', 'l1-2', 'l1-3', 'l1-4', 'l1-trail', 'l1-code'],
  },
  {
    no: 2, title: '마지막 라운드 키 복구', goal: '작은 SPN의 키를 코드로 복구한다', file: '02-key-recovery.html',
    sections: [['peel', '마지막 라운드만 거꾸로 푼다'], ['vote', '필터와 투표'], ['prob', '필요한 확률'], ['snr', '신호 대 잡음비'], ['experiment', '실험'], ['cost', '일반적인 틀과 비용'], ['practice', '연습 문제']],
    problems: ['l2-filter', 'l2-1', 'l2-2', 'l2-3', 'l2-snr', 'l2-code', 'l2-master'],
  },
  {
    no: 3, title: '확산과 AES의 안전성', goal: 'AES 4라운드에 활성 S-box가 25개 이상인 이유를 설명한다', file: '03-aes-diffusion.html',
    sections: [['active', '활성 S-box의 수'], ['linear', '선형 사상'], ['branch', '분기수'], ['aes25', '25개가 필요한 이유'], ['tools', '경로를 찾는 도구'], ['practice', '연습 문제']],
    problems: ['l3-branch', 'l3-c1c3', 'l3-1', 'l3-2', 'l3-3', 'l3-pattern', 'l3-code'],
  },
  {
    no: 4, title: 'DES 구조와 키 후보 줄이기', goal: '입출력 차분으로 S-box 키 후보를 좁힌다', file: '04-des-key-candidates.html',
    sections: [['feistel', 'DES의 전체 구조'], ['f', '라운드 함수 F'], ['ddt', 'DES S-box의 DDT'], ['narrow', '키 후보 좁히기'], ['two', '왜 두 개가 남았을까'], ['full', '라운드 키 48비트'], ['practice', '연습 문제']],
    problems: ['l4-si', 'l4-1', 'l4-2', 'l4-3', 'l4-pair', 'l4-code'],
  },
  {
    no: 5, title: '라운드 수와 공격의 어려움', goal: '라운드가 늘 때 필요한 데이터가 왜 급격히 느는지 설명한다', file: '05-rounds.html',
    sections: [['product', '확률은 라운드마다 곱해진다'], ['idle', '쉬는 라운드'], ['outer', '특성이 덮지 않는 라운드'], ['data', '라운드 수와 데이터 양'], ['known', '평문을 고를 수 없다면'], ['design', '설계자가 얻은 교훈'], ['practice', '연습 문제']],
    problems: ['l5-mult', 'l5-idle', 'l5-outer', 'l5-data', 'l5-1', 'l5-2', 'l5-3', 'l5-4'],
  },
  {
    no: 6, title: '부정 차분(truncated differential)', goal: '차분의 일부만 예측해 키를 거른다', file: '06-truncated.html',
    sections: [['ddt', '눈에 띄는 DDT'], ['sum', '특성 하나와 여러 길의 합'], ['spread', '차분이 퍼지는 모양'], ['terms', '용어 정리'], ['erase', '4라운드 공격: 지우기'], ['structure', '5라운드 공격과 구조'], ['practice', '연습 문제']],
    problems: ['l6-mask', 'l6-1', 'l6-2', 'l6-3', 'l6-struct', 'l6-4', 'l6-code'],
  },
  {
    no: 7, title: 'AES의 부정 차분', goal: '2, 3라운드 AES를 무작위 치환과 구별한다', file: '07-aes-truncated.html',
    sections: [['diagonal', '대각선과 반대각선'], ['linear', 'MixColumns는 선형이다'], ['rounds', '2라운드와 3라운드'], ['game', '구별 공격이란'], ['two', '2라운드 구별기'], ['three', '3라운드 구별기'], ['practice', '연습 문제']],
    problems: ['l7-cells', 'l7-2', 'l7-1', 'l7-random', 'l7-3', 'l7-4', 'l7-code'],
  },
  {
    no: 8, title: '인테그럴 공격(integral, Square)', goal: 'Λ-set으로 3라운드 AES를 구별한다', file: '08-integral.html',
    sections: [['sets', 'Λ-set과 세 가지 바이트'], ['steps', '단계마다 바뀌는 방법'], ['three', '3라운드 구별기'], ['four', '4라운드 키 복구'], ['five', '5라운드 키 복구'], ['general', '일반화'], ['practice', '연습 문제']],
    problems: ['l8-1', 'l8-mix', 'l8-2', 'l8-3', 'l8-general', 'l8-4', 'l8-code'],
  },
  {
    no: 9, title: '불가능 차분(impossible differential)', goal: '확률 0인 차분으로 틀린 키를 지운다', file: '09-impossible.html',
    sections: [['idea', '기본 생각'], ['miss', '가운데서 어긋나기'], ['count', '틀린 키는 몇 개 남나'], ['mini', 'Mini-AES'], ['four', '4라운드 불가능 차분'], ['five', 'Mini-AES 5라운드 공격'], ['aes', 'AES 5라운드 공격'], ['practice', '연습 문제']],
    problems: ['l9-filter', 'l9-1', 'l9-2', 'l9-3', 'l9-data', 'l9-4', 'l9-code'],
  },
  {
    no: 10, title: '부메랑, 렉탱글 공격', goal: '짧은 차분 두 개를 이어 붙인다', file: '10-boomerang.html',
    sections: [['split', '무엇을 가정하나'], ['return', '돌아오는 이유'], ['cost', '공격 절차와 데이터'], ['amplified', '증폭 부메랑'], ['rectangle', '렉탱글 공격'], ['experiment', 'SPN으로 해 본 실험'], ['practice', '연습 문제']],
    problems: ['l10-path', 'l10-1', 'l10-2', 'l10-3', 'l10-random', 'l10-4', 'l10-code'],
  },
];

/* 본문에서 점선 밑줄로 표시하는 용어의 뜻 */
const TERMS = {
  diff: ['차분', '두 값의 XOR. x′ = x ⊕ x*'],
  sbox: ['S-box', '입력을 표에 따라 바꾸는 부품. 블록 암호에서 비선형을 담당한다.'],
  active: ['활성 S-box', '입력 차분이 0이 아닌 S-box. 여기서만 차분이 확률적으로 변한다.'],
  ddt: ['DDT(차분 분포표)', '입력 차분마다 각 출력 차분이 몇 번 나오는지 센 표.'],
  trail: ['차분 특성(경로, trail)', '중간 라운드의 차분까지 모두 정한 하나의 길.'],
  nibble: ['니블', '4비트 묶음. 16진수 한 자리와 같다.'],
  right: ['옳은 쌍(right pair)', '정한 차분 경로를 실제로 따른 평문 쌍.'],
  expect: ['기대값', '같은 실험을 아주 많이 반복했을 때의 평균. 확률 p인 시도를 N번 하면 성공 횟수의 기대값은 N × p.'],
  indep: ['독립', '한쪽 결과가 다른 쪽 결과에 영향을 주지 않는 것.'],
  branch: ['분기수(branch number)', '선형 계층의 입력과 출력에서 활성 칸 수를 더한 값의 최솟값.'],
  mds: ['MDS 행렬', '분기수가 가능한 최댓값에 도달한 행렬. 입력이 4칸이면 5.'],
  truncated: ['부정 차분(truncated differential)', '차분의 모든 비트가 아니라 일부 비트만 정한 차분.'],
  structure: ['구조(structure)', '여러 키 후보에 함께 쓸 수 있도록 일부 니블만 모두 바꿔 만든 평문 묶음.'],
  distinguisher: ['구별기(distinguisher)', '암호와 무작위 치환을 구별해 내는 성질이나 방법.'],
  permutation: ['무작위 치환', '서로 다른 입력을 서로 다른 출력으로 보내는 표 중 하나를 무작위로 고른 것.'],
  lambda: ['Λ-set', '한 바이트만 0부터 255까지 모두 지나고 나머지는 고정된 평문 256개.'],
  balanced: ['balanced(B)', '묶음의 값을 모두 XOR하면 0인 상태.'],
  quartet: ['사중쌍(quartet)', '두 평문 쌍을 함께 묶은 평문 네 개.'],
  iterative: ['반복 특성(iterative characteristic)', '시작 차분과 끝 차분이 같아 몇 번이고 이어 붙일 수 있는 특성.'],
  chosen: ['선택 평문 공격', '공격자가 원하는 평문을 골라 그 암호문을 얻을 수 있다고 가정하는 공격.'],
  known: ['알려진 평문 공격', '평문을 고를 수는 없고, 주어진 평문과 암호문 쌍만 쓸 수 있다고 가정하는 공격.'],
  feistel: ['Feistel 구조', '블록을 반으로 나누고, 한쪽으로 계산한 F 값을 다른 쪽에 XOR하는 구조.'],
};

/* 분야 등록. prefix는 이 분야의 문제 id 첫 글자, last는 마지막으로 본 강의를 저장하는 이름이다 */
(window.SUBJECTS ||= {}).crypto = {
  name: '암호 분석', desc: '차분 분석을 10강으로 나눠 정리했습니다. 값을 직접 바꿔 보며 공격을 따라갑니다.',
  home: 'cryptanalysis.html', dir: 'lessons/', prefix: 'l', last: 'last', course: COURSE, terms: TERMS,
};
