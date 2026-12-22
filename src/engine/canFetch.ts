// 앱의 파일을 지금 받을 수 있는지
export async function canFetch(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok
  } catch {
    return false
  }
}
