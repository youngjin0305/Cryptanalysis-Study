/* 강의 목록. 새 강의를 쓰면 여기에 file, sections, problems를 채우고 lessons/에 HTML을 추가한다. */
const COURSE = [
  {
    no: 1, title: '차분, DDT, 차분 경로', range: '1번 p.2–6, 9–34', goal: '경로를 찾고 확률을 계산한다', file: '01-differential.html',
    sections: [['prep', '준비 지식'], ['cancel', '차분을 보면 키가 사라진다'], ['ddt', 'DDT'], ['trail', '차분 경로'], ['confuse', '헷갈리기 쉬운 곳'], ['practice', '연습 문제']],
    problems: ['l1-xor', 'l1-active', 'l1-1', 'l1-2', 'l1-3', 'l1-4', 'l1-trail', 'l1-code'],
  },
  {
    no: 2, title: '마지막 라운드 키 복구', range: '1번 p.7–8, 35–48', goal: '작은 SPN의 키를 코드로 복구한다', file: '02-key-recovery.html',
    sections: [['peel', '마지막 라운드만 거꾸로 푼다'], ['vote', '필터와 투표'], ['prob', '필요한 확률'], ['snr', '신호 대 잡음비'], ['experiment', '실험'], ['cost', '일반적인 틀과 비용'], ['practice', '연습 문제']],
    problems: ['l2-filter', 'l2-1', 'l2-2', 'l2-3', 'l2-snr', 'l2-code', 'l2-master'],
  },
  {
    no: 3, title: '확산과 AES의 안전성', range: '1번 p.49–53', goal: 'AES 4라운드에 활성 S-box가 25개 이상인 이유를 설명한다', file: '03-aes-diffusion.html',
    sections: [['active', '활성 S-box의 수'], ['linear', '선형 사상'], ['branch', '분기수'], ['aes25', '25개가 필요한 이유'], ['tools', '경로를 찾는 도구'], ['practice', '연습 문제']],
    problems: ['l3-branch', 'l3-c1c3', 'l3-1', 'l3-2', 'l3-3', 'l3-pattern', 'l3-code'],
  },
  {
    no: 4, title: 'DES 구조와 키 후보 줄이기', range: '1번 p.54–94', goal: '입출력 차분으로 S-box 키 후보를 좁힌다', file: '04-des-key-candidates.html',
    sections: [['feistel', 'DES의 전체 구조'], ['f', '라운드 함수 F'], ['ddt', 'DES S-box의 DDT'], ['narrow', '키 후보 좁히기'], ['two', '왜 두 개가 남았을까'], ['full', '라운드 키 48비트'], ['practice', '연습 문제']],
    problems: ['l4-si', 'l4-1', 'l4-2', 'l4-3', 'l4-pair', 'l4-code'],
  },
  { no: 5, title: '라운드를 줄인 DES 공격', range: '1번 p.95–133', goal: '2, 4, 8라운드 공격의 차이를 설명한다' },
  { no: 6, title: '부정 차분(truncated differential)', range: '2번 Part 2 p.2–44', goal: '차분의 일부만 예측해 키를 거른다' },
  { no: 7, title: 'AES의 부정 차분', range: '2번 Part 2 p.45–52', goal: '2, 3라운드 AES를 무작위 치환과 구별한다' },
  { no: 8, title: '인테그럴 공격(integral, Square)', range: '2번 Part 2 p.53–67', goal: 'Λ-set으로 3라운드 AES를 구별한다' },
  { no: 9, title: '불가능 차분(impossible differential)', range: '2번 Part 3 전체', goal: '확률 0인 차분으로 틀린 키를 지운다' },
  { no: 10, title: '부메랑, 렉탱글 공격', range: '2번 Part 4 전체', goal: '짧은 차분 두 개를 이어 붙인다' },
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
  feistel: ['Feistel 구조', '블록을 반으로 나누고, 한쪽으로 계산한 F 값을 다른 쪽에 XOR하는 구조.'],
};
