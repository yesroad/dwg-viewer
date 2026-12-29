import { afterEach, expect, test, vi } from 'vitest'
import { takeLaunchedFiles } from './launchedFiles'

const DWG = 'AC1032\0\0\0'
const DXF = '0\nSECTION\n2\nENTITIES\n'

afterEach(() => vi.unstubAllGlobals())

async function launch(name: string, content: string) {
  const file = new File([content], name)
  vi.stubGlobal('launchQueue', {
    setConsumer: (consumer: (params: object) => void) => consumer({ files: [{ getFile: async () => file }] }),
  })
  const [launched] = await takeLaunchedFiles()
  expect(launched.size).toBe(file.size)
  return launched.name
}

test.each([
  ['번호만 있는 것', 'msf%3A18', DWG, '이름 없는 도면.dwg'],
  ['번호만 있는 DXF', '1000004321', DXF, '이름 없는 도면.dxf'],
  ['경로째 적힌 것', 'primary%3ADownload%2F1%EC%B8%B5%20%ED%8F%89%EB%A9%B4%EB%8F%84.dxf', DXF, '1층 평면도.dxf'],
])('크롬이 파일 이름 대신 준 주소의 끝부분에서 이름을 찾음: %s', async (_, given, content, name) => {
  expect(await launch(given, content)).toBe(name)
})

test.each([
  ['1층: 평면도.dwg', '1층: 평면도.dwg'],
  ['%C6%F2%B8%E9%B5%B5.dwg', '%C6%F2%B8%E9%B5%B5.dwg'],
  ['확장자 없는 평면도', '확장자 없는 평면도.dwg'],
])('크롬이 준 진짜 이름 "%s"은 그대로 둠', async (given, name) => {
  expect(await launch(given, DWG)).toBe(name)
})

test('이름이 없고 도면도 아닌 파일은 도면으로 바꾸지 않음', async () => {
  expect(await launch('msf%3A19', '도면이 아닌 글')).toBe('msf%3A19')
})
