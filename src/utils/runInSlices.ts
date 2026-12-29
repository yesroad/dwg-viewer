// 이만큼 일할 때마다 차례를 넘김. 이보다 길면 화면이 멈춘 것으로 느껴짐
const SLICE_MS = 50

// 오래 걸리는 계산을 나눠 하고, 사이마다 브라우저가 화면을 그리고 누른 것을 처리하게 함. work는 자주 멈추는(yield) 계산
export async function runInSlices<T>(work: Generator<void, T>): Promise<T> {
  const end = performance.now() + SLICE_MS
  let step = work.next()
  while (!step.done && performance.now() < end) step = work.next()
  if (step.done) return step.value
  await new Promise((resolve) => setTimeout(resolve))
  return runInSlices(work)
}
