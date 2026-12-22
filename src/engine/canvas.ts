export function createCanvas(width: number, height: number, settings?: CanvasRenderingContext2DSettings) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d', settings)
  if (!context) throw new Error('이 브라우저에서는 이미지를 만들 수 없어요.')
  return { canvas, context }
}

// 크기를 0으로 줄이는 것은 사파리가 다 쓴 캔버스의 메모리를 늦게 돌려주기 때문
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0
  canvas.height = 0
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) resolve(image)
      else reject(new Error('이 기기에서 만들 수 있는 크기를 넘었어요.'))
      releaseCanvas(canvas)
    }, 'image/png')
  })
}
