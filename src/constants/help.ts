import {
  ArchiveIcon,
  ArrowsOutCardinalIcon,
  ArrowsOutSimpleIcon,
  BookOpenIcon,
  CheckIcon,
  CircleHalfIcon,
  CornersOutIcon,
  CrosshairIcon,
  CubeIcon,
  DesktopIcon,
  DeviceMobileIcon,
  ExportIcon,
  EyeIcon,
  FileIcon,
  FilePdfIcon,
  FilesIcon,
  FolderIcon,
  FolderOpenIcon,
  FrameCornersIcon,
  HandTapIcon,
  HardDrivesIcon,
  ImageIcon,
  InfoIcon,
  LayoutIcon,
  LinkIcon,
  LockIcon,
  MagnifyingGlassIcon,
  PencilSimpleLineIcon,
  PlusIcon,
  PrinterIcon,
  RulerIcon,
  ShareNetworkIcon,
  SquaresFourIcon,
  StackIcon,
  TextTIcon,
  WarningIcon,
  WifiSlashIcon,
  type Icon,
} from '@phosphor-icons/react'
import type { Device } from '@/types/device'
import type { HelpTermId, HelpTopicId } from '@/types/help'
import { OPENABLE_FORMATS_TEXT } from './fileFormat'
import { CTRL_KEY } from './shortcut'

export type HelpItem = {
  Icon: Icon
  name: string
  text: string
  // 마우스로 쓰는 화면에서 다르게 설명할 때
  pcText?: string
  // 몇몇 기기에만 해당할 때
  devices?: Device[]
  // 설치한 앱에만(true), 또는 브라우저에만(false) 해당할 때
  isInstalled?: boolean
}

type HelpTopic = { title: string; summary: string; Icon: Icon; items: HelpItem[] }

const BROWSER_STORAGE_TEXT =
  '도면의 사본과 마크업은 이 기기의 브라우저에만 보관해요. 브라우저 데이터를 지우면 함께 지워져요.'

// 적힌 순서가 곧 주제 목록의 순서
export const HELP_TOPICS: Record<HelpTopicId, HelpTopic> = {
  start: {
    title: '시작하기',
    summary: '파일 열기, 저장되는 곳',
    Icon: FolderOpenIcon,
    items: [
      {
        Icon: PlusIcon,
        name: '파일 열기',
        text: `${OPENABLE_FORMATS_TEXT} 파일을 골라 열어요.`,
        pcText: `${OPENABLE_FORMATS_TEXT} 파일을 골라 열어요. 화면에 끌어다 놓아도 돼요.`,
      },
      {
        Icon: ShareNetworkIcon,
        name: '공유로 받기',
        text: '홈 화면에 추가하면 다른 앱의 공유 메뉴에서 바로 열 수 있어요.',
        devices: ['android'],
        isInstalled: false,
      },
      {
        Icon: ShareNetworkIcon,
        name: '공유로 받기',
        text: '다른 앱의 공유 메뉴에서 이 앱을 고르면 바로 열려요.',
        devices: ['android'],
        isInstalled: true,
      },
      {
        Icon: FileIcon,
        name: '내 파일에서 열기',
        text: '안드로이드 앱을 쓰면 내 파일에서 도면을 눌러 바로 열 수 있어요. 설치 파일은 설정에서 받아요.',
        devices: ['android'],
      },
      {
        Icon: ShareNetworkIcon,
        name: '다른 앱에서 받은 도면',
        text: '파일 앱에 저장한 뒤 파일 열기로 열어요.',
        devices: ['ios'],
      },
      {
        Icon: HardDrivesIcon,
        name: '사본 저장',
        text: '도면을 처음 열면 목록에 미리보기가 생겨요. 연 도면은 이 기기에만 저장돼서 다음에 바로 열려요. 원본 파일은 따로 보관해 주세요.',
      },
      {
        Icon: FolderIcon,
        name: '폴더',
        text: '현장별로 폴더를 만들어 정리해요. 폴더 안에서 연 도면은 그 폴더에 들어가요.',
      },
      { Icon: WifiSlashIcon, name: '오프라인', text: '한 번 연 뒤에는 인터넷이 없어도 써요.' },
      {
        Icon: DeviceMobileIcon,
        name: '홈 화면에 추가',
        text: '설정에서 추가하면 앱처럼 열려요.',
        devices: ['ios', 'android'],
        isInstalled: false,
      },
      {
        Icon: DesktopIcon,
        name: '앱 설치',
        text: '설정에서 설치하면 앱처럼 열려요.',
        devices: ['pc'],
        isInstalled: false,
      },
    ],
  },
  view: {
    title: '도면 보기',
    summary: '확대, 레이어, 측정, 검색',
    Icon: EyeIcon,
    items: [
      {
        Icon: ArrowsOutCardinalIcon,
        name: '확대와 이동',
        text: '두 손가락으로 확대하고 한 손가락으로 옮겨요.',
        pcText: '휠로 확대하고 끌어서 옮겨요.',
      },
      {
        Icon: CornersOutIcon,
        name: '전체 보기',
        text: '도면 전체를 화면에 맞춰요.',
        pcText: '도면 전체를 화면에 맞춰요. 단축키는 F예요.',
      },
      {
        Icon: ArrowsOutSimpleIcon,
        name: '도면만 보기',
        text: '버튼을 숨기고 크게 봐요. 긴 도면은 돌려서 채워요.',
        pcText: '버튼과 목록을 숨기고 크게 봐요. Esc로 끝내요.',
      },
      { Icon: LayoutIcon, name: '모형과 배치', text: '모형은 실제 크기로 그린 공간, 배치는 출력할 용지예요.' },
      { Icon: StackIcon, name: '레이어', text: '벽, 창호, 치수처럼 나눈 층을 켜고 꺼요.' },
      { Icon: RulerIcon, name: '측정과 마크업', text: '거리와 면적을 재고, 구름이나 문자로 확인할 곳을 표시해요.' },
      {
        Icon: MagnifyingGlassIcon,
        name: '문자 검색',
        text: '도면 안의 글자를 찾아 그 자리로 옮겨 가요.',
        pcText: `도면 안의 글자를 찾아 옮겨 가요. 단축키는 ${CTRL_KEY}+F예요.`,
      },
      { Icon: CircleHalfIcon, name: '배경', text: '검정, 흰색, 흑백. 햇빛 아래에서는 흑백이 읽기 쉬워요.' },
    ],
  },
  pdf: {
    title: 'PDF 보기',
    summary: '쪽 넘기기, 검색, 비밀번호',
    Icon: FilePdfIcon,
    items: [
      {
        Icon: FilesIcon,
        name: '쪽 넘기기',
        text: '화살표를 눌러 한 쪽씩 넘겨요.',
        pcText: '화살표를 눌러 한 쪽씩 넘겨요. 단축키는 PageUp, PageDown이에요.',
      },
      {
        Icon: ArrowsOutCardinalIcon,
        name: '확대와 이동',
        text: '두 손가락으로 확대하고 한 손가락으로 옮겨요.',
        pcText: '휠로 확대하고 끌어서 옮겨요.',
      },
      {
        Icon: CornersOutIcon,
        name: '전체 보기',
        text: '한 쪽 전체를 화면에 맞춰요.',
        pcText: '한 쪽 전체를 화면에 맞춰요. 단축키는 F예요.',
      },
      {
        Icon: ArrowsOutSimpleIcon,
        name: '도면만 보기',
        text: '버튼을 숨기고 크게 봐요. 긴 쪽은 돌려서 채워요.',
        pcText: '버튼과 목록을 숨기고 크게 봐요. Esc로 끝내요.',
      },
      {
        Icon: MagnifyingGlassIcon,
        name: '문자 검색',
        text: '모든 쪽에서 글자를 찾아 그 자리로 옮겨 가요. 그림이나 선으로 된 글자는 찾지 못해요.',
        pcText: `모든 쪽에서 글자를 찾아 옮겨 가요. 단축키는 ${CTRL_KEY}+F예요. 그림이나 선으로 된 글자는 찾지 못해요.`,
      },
      {
        Icon: LockIcon,
        name: '비밀번호',
        text: '비밀번호가 걸린 PDF는 열 때마다 물어요. 비밀번호는 저장하지 않아요.',
      },
    ],
  },
  measure: {
    title: '측정과 마크업',
    summary: '점 찍는 법, 단위, 마크업',
    Icon: RulerIcon,
    items: [
      {
        Icon: CrosshairIcon,
        name: '점 찍기',
        text: '거리는 두 점, 연속 거리는 꺾이는 곳마다, 면적은 세 점 이상을 눌러요. 가까운 끝점이나 교차점에 정확히 붙어요.',
      },
      {
        Icon: HandTapIcon,
        name: '정확히 찍기',
        text: '길게 누르면 손가락 위에 십자선이 떠요. 그대로 움직여 맞추고 손을 떼세요.',
        pcText: '재는 중에도 휠로 확대하고 끌어서 옮길 수 있어요. 크게 보고 찍으세요.',
      },
      {
        Icon: CheckIcon,
        name: '끝내기와 취소',
        text: '거리는 두 점을 찍으면 끝나요. 연속 거리와 면적은 아래에 뜨는 확인을 누르세요.',
        pcText: '거리는 두 점을 찍으면 끝나요. 연속 거리와 면적은 Enter로 끝내고, 취소는 Esc예요.',
      },
      {
        Icon: RulerIcon,
        name: '단위',
        text: '도면의 숫자 1을 무엇으로 볼지 골라요. 늘 쓰는 단위는 설정에서 정해 두세요.',
      },
      { Icon: InfoIcon, name: '참고용', text: '측정값은 참고용이에요. 정확한 치수는 도면에 적힌 값으로 확인하세요.' },
      {
        Icon: PencilSimpleLineIcon,
        name: '마크업',
        text: '구름, 화살표, 사각형 같은 표시를 남겨요. 두 곳을 차례로 누르면 그려져요.',
      },
      {
        Icon: TextTIcon,
        name: '문자',
        text: '넣을 곳을 누르고 아래 칸에 입력한 뒤 확인을 눌러요.',
        pcText: '넣을 곳을 누르고 바로 입력해요. Enter로 끝내고 Esc로 취소해요.',
      },
      {
        Icon: HardDrivesIcon,
        name: '남는 곳',
        text: '마크업과 측정은 도면마다 이 기기에 저장돼서 다시 열어도 남아요. 원본 파일은 바뀌지 않아요.',
      },
    ],
  },
  export: {
    title: '내보내기와 인쇄',
    summary: '이미지, PDF, 원본 파일, 인쇄',
    Icon: ExportIcon,
    items: [
      {
        Icon: ImageIcon,
        name: '이미지',
        text: '메신저로 보내거나 문서에 넣을 때 써요. 보고 있는 배경 그대로 저장해요.',
      },
      {
        Icon: FilePdfIcon,
        name: 'PDF',
        text: '확대해도 선이 깨지지 않아요. 보는 배경이 흑백이면 흑백으로 저장해요.',
      },
      {
        Icon: FrameCornersIcon,
        name: '범위',
        text: '전체는 도면 전부, 현재 화면은 지금 보이는 곳이에요. 마크업을 넣으면 도면 밖에 적은 것까지 전체에 들어가요. 배치를 PDF로 저장하면 범위와 상관없이 용지 한 장이 그대로 나와요.',
      },
      {
        Icon: SquaresFourIcon,
        name: '도곽별',
        text: '모형에 여러 장을 그린 도면을 장마다 나눠요. 찾은 장 가운데 내보낼 장을 고르고, 번호는 위 줄부터 왼쪽에서 오른쪽 순서예요. PDF는 한 파일에 장마다 한 쪽, 이미지는 장마다 한 파일이고 여러 장이면 ZIP 하나로 저장해요. 공유하면 이미지를 여러 장 그대로 보내요. 닫힌 폴리선으로 그린 도곽만 찾아요.',
      },
      { Icon: FileIcon, name: '원본 파일', text: '받은 DWG, DXF를 바꾸지 않고 그대로 저장해요.' },
      { Icon: ShareNetworkIcon, name: '공유', text: '다른 앱으로 바로 보내요.', devices: ['ios'] },
      {
        Icon: ShareNetworkIcon,
        name: '공유',
        text: '이미지와 PDF를 다른 앱으로 바로 보내요. 원본 파일은 저장한 뒤 보내 주세요.',
        devices: ['android'],
      },
      {
        Icon: ShareNetworkIcon,
        name: '공유',
        text: '다른 앱으로 바로 보내요. 공유 버튼이 없으면 저장한 뒤 보내 주세요.',
        devices: ['pc'],
      },
      {
        Icon: PrinterIcon,
        name: '인쇄',
        text: '지금 보이는 곳을 흰 바탕에 검정 선으로 인쇄해요. 용지와 방향은 인쇄 창에서 골라요. 축척대로 인쇄하려면 배치를 PDF로 저장해 실제 크기(100%)로 인쇄해요.',
      },
      {
        Icon: PencilSimpleLineIcon,
        name: '마크업 포함',
        text: '마크업이나 측정이 있으면 이미지, PDF, 인쇄에 함께 넣을지 골라요. 측정선 옆에는 잰 값을 적어요.',
      },
    ],
  },
  keep: {
    title: '알아둘 것',
    summary: '원본 파일, 저장, 백업',
    Icon: InfoIcon,
    items: [
      { Icon: FileIcon, name: '원본 파일', text: '도면을 열거나 내보내도 원본 파일은 바뀌지 않아요.' },
      { Icon: HardDrivesIcon, name: '저장', text: BROWSER_STORAGE_TEXT, devices: ['android', 'pc'] },
      { Icon: HardDrivesIcon, name: '저장', text: BROWSER_STORAGE_TEXT, devices: ['ios'], isInstalled: false },
      {
        Icon: HardDrivesIcon,
        name: '저장',
        text: '도면의 사본과 마크업은 이 앱에만 보관해요. 홈 화면에서 앱을 지우면 함께 지워져요.',
        devices: ['ios'],
        isInstalled: true,
      },
      {
        Icon: ArchiveIcon,
        name: '백업',
        text: '설정에서 도면, 폴더, 마크업과 측정을 파일 하나로 내보내요. 다른 기기에서 그 파일을 가져오면 없는 것만 추가하고, 있던 것은 지우지 않아요.',
      },
      {
        Icon: DeviceMobileIcon,
        name: '홈 화면에 추가',
        text: '사파리에 저장한 도면은 오래 쓰지 않으면 지워질 수 있어요. 홈 화면에 추가해서 쓰면 남아 있어요.',
        devices: ['ios'],
        isInstalled: false,
      },
      {
        Icon: WarningIcon,
        name: '원본과 다르게 보일 때',
        text: '대체된 폰트나 표시 못 한 객체는 도면 정보에서 볼 수 있어요.',
      },
    ],
  },
  terms: {
    title: '용어',
    summary: '레이어, 블록, 도곽 등',
    Icon: BookOpenIcon,
    items: [
      { Icon: FileIcon, name: 'DWG, DXF', text: '캐드 도면 파일 형식이에요. 둘 다 열 수 있어요.' },
      { Icon: StackIcon, name: '레이어', text: '벽, 창호, 치수처럼 종류별로 나눈 층이에요.' },
      { Icon: CubeIcon, name: '블록', text: '여러 선을 하나로 묶어 반복해서 쓰는 부품이에요.' },
      { Icon: LayoutIcon, name: '모형, 배치', text: '실제 크기로 그리는 공간과 출력할 용지 화면이에요.' },
      { Icon: FrameCornersIcon, name: '도곽', text: '도면 한 장을 둘러싼 테두리 틀이에요.' },
      { Icon: LinkIcon, name: 'Xref', text: '다른 도면 파일을 불러와 겹쳐 보이게 한 외부 참조예요.' },
      { Icon: CrosshairIcon, name: '객체 스냅', text: '끝점, 교차점 같은 정확한 점에 붙는 기능이에요.' },
    ],
  },
}

export const HELP_TERMS: Record<HelpTermId, { name: string; text: string }> = {
  osnap: {
    name: '객체 스냅',
    text: '끝점, 교차점, 중간점에 붙는 기능이에요. 켜 두면 그 점 가까이를 눌러도 정확히 맞춰져요.',
  },
  sheet: {
    name: '도곽',
    text: '도면 한 장을 둘러싼 테두리 틀이에요. 도곽별을 고르면 모형에 여러 장을 그린 도면을 장마다 나눠 저장해요.',
  },
  xref: {
    name: 'Xref',
    text: '다른 도면 파일을 불러와 겹쳐 보이게 한 외부 참조예요. 그 내용은 이 파일에 들어 있지 않아 보이지 않아요. 필요하면 하나로 결합한 도면을 받아 주세요.',
  },
}
