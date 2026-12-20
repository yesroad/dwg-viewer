import './print.css'

const PRINT_AREA_CLASS = 'print-area'

// 인쇄가 끝나자마자 지우지 않는 것은 인쇄 창이 열린 동안 이미지를 다시 읽는 브라우저가 있기 때문. 계속 남겨 두면 나중에 브라우저 메뉴로 인쇄할 때 앞의 도면이 나오는 문제
function removeOnNextPress(area: HTMLElement) {
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, () => area.remove(), { once: true, capture: true })
  }
}

export async function printImage(image: Blob): Promise<void> {
  const url = URL.createObjectURL(image)
  const picture = new Image()
  picture.src = url
  picture.alt = ''
  await picture.decode()
  URL.revokeObjectURL(url)

  document.querySelector(`.${PRINT_AREA_CLASS}`)?.remove()
  const area = document.createElement('div')
  area.className = PRINT_AREA_CLASS
  area.append(picture)
  document.body.append(area)
  window.addEventListener('afterprint', () => removeOnNextPress(area), { once: true })
  window.print()
}
