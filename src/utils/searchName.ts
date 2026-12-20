// 맥과 아이폰의 파일 이름은 자모가 풀려 있어, 친 글자와 같아도 다른 글자로 보이는 것 방지
const normalize = (text: string) => text.normalize('NFC').trim().toLowerCase()

export function searchByName<T extends { name: string }>(items: T[], query: string): T[] {
  const keyword = normalize(query)
  return items.filter((item) => normalize(item.name).includes(keyword))
}
