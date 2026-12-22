import type { MarkupKind } from '@/types/markup'

export const MARKUP_LABEL: Record<MarkupKind, string> = {
  cloud: '구름',
  arrow: '화살표',
  text: '문자',
  rect: '사각형',
  circle: '원',
  highlight: '형광펜',
}

// 받은 점의 수에 맞는 안내. 문자는 넣을 곳을 누른 뒤 글을 입력함
export const MARKUP_GUIDES: Record<MarkupKind, readonly [string, string]> = {
  cloud: ['구름으로 감쌀 곳의 한쪽 구석을 누르세요.', '반대쪽 구석을 누르세요.'],
  arrow: ['화살표를 시작할 곳을 누르세요.', '화살표가 가리킬 곳을 누르세요.'],
  text: ['문자를 넣을 곳을 누르세요.', '문자를 입력하세요.'],
  rect: ['사각형의 한쪽 구석을 누르세요.', '반대쪽 구석을 누르세요.'],
  circle: ['원의 가운데를 누르세요.', '원이 지나갈 곳을 누르세요.'],
  highlight: ['칠할 곳의 한쪽 구석을 누르세요.', '반대쪽 구석을 누르세요.'],
}
