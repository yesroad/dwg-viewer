// 하나씩 차례로 돌려 결과를 같은 순서로. 큰 캔버스를 쓰는 일을 한꺼번에 돌리면 메모리가 모자라는 문제
export function mapInOrder<T, R>(items: readonly T[], run: (item: T, index: number) => Promise<R>): Promise<R[]> {
  return items.reduce<Promise<R[]>>(
    async (done, item, index) => [...(await done), await run(item, index)],
    Promise.resolve([]),
  )
}
