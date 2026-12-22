import {
  acapSetMeasurementDrawColor,
  AcApDocManager,
  AcApSettingManager,
  acedInteractionStrategy,
  AcEdPromptStatus,
  collectMeasurementRecords,
  listLayoutMeasurements,
  placeMeasurementRecord,
  removeMeasurement,
  subscribeMeasurements,
  type AcApMeasurementRecord,
  type AcEditor,
} from '@mlightcad/cad-simple-viewer'
import {
  AcCmColor,
  AcDbOsnapMode,
  acdbOsnapModesToMask,
  AcDbSystemVariables,
  AcDbSysVarManager,
} from '@mlightcad/data-model'
import { AcTrViewportView } from '@mlightcad/three-renderer'
import { CROSSING_GUIDE, MEASURE_GUIDES, MEASURE_MIN_POINTS } from '@/constants/measure'
import type { Point } from '@/types/engine'
import type { Measurement, MeasureKind } from '@/types/measure'
import { isCrossing } from '@/utils/measure'
import { changeAnnotation, measureDraft, measurement } from './status'

type Session = {
  kind: MeasureKind
  // 찍은 점
  points: Point[]
  // 방금 누른 자리가 앞의 선을 가로질러 다시 받는 중인지
  isCrossing: boolean
  isFinished: boolean
  isCancelled: boolean
}

type GetPoint = AcEditor['getPoint']

const COMMAND: Record<MeasureKind, string> = { distance: 'measuredistance', area: 'measurearea' }
const SNAP_MODES = acdbOsnapModesToMask([AcDbOsnapMode.EndPoint, AcDbOsnapMode.MidPoint, AcDbOsnapMode.Intersection])

// 검은 바탕과 흰 바탕 어느 쪽에서도 보이는 파랑. engine.css의 --ml-ui-canvas-line과 같은 값
export const LINE_COLOR = '#3b82f6'

// 뷰포트의 끝에 딱 붙은 점이 좌표를 바꾸다 생긴 오차로 밖이 되지 않게 하는 여유
const VIEWPORT_MARGIN = 1e-6

let session: Session | null = null

// 다시 그리는 동안 맡아 둔 측정
let kept: AcApMeasurementRecord[] = []

// 배치의 좌표는 종이 위의 자리라, 그대로 재면 도면에 적힌 치수의 몇십 분의 1로 나옴. 뷰포트 하나 안에서 쟀으면 거기에 비친 모형의 좌표로 바꿈
function toMeasurement(kind: MeasureKind, points: Point[]): Measurement {
  const { curView } = AcApDocManager.instance
  if (curView.activeLayoutBtrId === curView.modelSpaceBtrId) return { kind, points, isOnPaper: false }
  const [viewport] = [...curView.activeLayoutView.viewportViews]
    .filter(({ viewport: { box } }) => {
      const area = box.clone().expandByScalar(VIEWPORT_MARGIN)
      return points.every((point) => area.containsPoint(point))
    })
    // 겹쳐 있으면 큰 뷰포트 위에 놓인 작은 쪽
    .toSorted((a, b) => a.viewport.width * a.viewport.height - b.viewport.width * b.viewport.height)
  if (!viewport) return { kind, points, isOnPaper: true }
  return { kind, points: points.map((point) => viewport.paperPointToModel(point)), isOnPaper: false }
}

export function readMeasurement(): Measurement | null {
  const geometry = listLayoutMeasurements(AcApDocManager.instance.curView).at(-1)?.geometry
  if (geometry?.type === 'distance') return toMeasurement('distance', [geometry.start, geometry.end])
  if (geometry?.type === 'area') return toMeasurement('area', geometry.points)
  return null
}

function getGuide({ kind, points, isCrossing: isAskingAgain }: Session): string {
  if (isAskingAgain) return CROSSING_GUIDE
  const guides = MEASURE_GUIDES[kind]
  return guides[Math.min(points.length, guides.length - 1)]
}

function canFinish({ kind, points }: Session): boolean {
  return kind === 'area' && points.length >= MEASURE_MIN_POINTS.area
}

function showDraft(current: Session, cursor?: Point) {
  const { kind, points } = current
  measureDraft.set({
    ...toMeasurement(kind, cursor ? [...points, cursor] : points),
    guide: getGuide(current),
    canFinish: canFinish(current),
    hasPanel: acedInteractionStrategy().point.usesSessionChrome,
  })
}

// 엔진의 측정 명령은 점을 하나 받을 때마다 getPoint를 부름. 몇 번째 점인지, 스냅까지 거친 커서가 어디인지, 취소했는지는 여기서만 알 수 있음
function followPrompts(getPoint: GetPoint): GetPoint {
  const askPoint = async (current: Session, options: Parameters<GetPoint>[0]): ReturnType<GetPoint> => {
    showDraft(current)
    // 휴대폰의 입력 패널에 보이는 안내와 확인 버튼
    options.message = getGuide(current)
    options.allowNone = canFinish(current)
    const result = await getPoint(options)
    // 엔진은 앞의 선을 가로지르는 자리를 누르면 그 점을 빼고 측정을 끝내기 때문
    current.isCrossing =
      result.status === AcEdPromptStatus.OK && result.value !== undefined && isCrossing(current.points, result.value)
    return current.isCrossing ? askPoint(current, options) : result
  }

  return async (options) => {
    if (!session) return getPoint(options)
    const current = session
    // 기준점이 있으면 엔진이 선을 한 번 더 그리고, 배치에서 종이 위의 길이를 패널에 적음. 직교 모드를 켠 채 저장한 도면에서는 다음 점이 기준점의 가로나 세로로만 움직여, 비스듬한 거리가 틀리게 나오는 문제
    options.useBasePoint = false
    const { jig } = options
    if (jig) {
      const update = jig.update.bind(jig)
      jig.update = (cursor) => {
        showDraft(current, cursor)
        update(cursor)
      }
    }

    const result = await askPoint(current, options)
    if (result.status === AcEdPromptStatus.OK && result.value) {
      // 새로 재기 시작하면 앞에 잰 것은 지움
      if (current.points.length === 0) removeMeasurements()
      current.points.push(result.value)
    }
    current.isCancelled = result.status === AcEdPromptStatus.Cancel && !current.isFinished
    return result
  }
}

export function setupMeasure(): void {
  const { editor } = AcApDocManager.instance.curView
  editor.getPoint = followPrompts(editor.getPoint.bind(editor))
  // 엔진은 뷰포트 테두리에서 40px 안을 누르면 테두리를 고르는 것으로 보고, 거기 비친 선의 끝점에 붙지 않음. 뷰포트를 고르는 기능이 없는 앱이라 늘 안을 보는 쪽
  AcTrViewportView.prototype.isNearPaperBorder = () => false
  subscribeMeasurements(() => measurement.set(readMeasurement()))
  acapSetMeasurementDrawColor(new AcCmColor().setRGBFromCss(LINE_COLOR))
}

// 점을 다 찍거나 취소할 때까지 대기
export async function startMeasuring(kind: MeasureKind, isSnapOn: boolean): Promise<void> {
  const engine = AcApDocManager.instance
  // 커서 옆에 안내와 좌표 입력 칸을 띄우지 않는 값. 도면마다 따로 있어 잴 때마다 정함
  AcDbSysVarManager.instance().setVar(AcDbSystemVariables.DYNMODE, 0, engine.curDocument.database)
  AcApSettingManager.instance.apply({ osnapModes: isSnapOn ? SNAP_MODES : 0 }, { persist: false })

  const current: Session = { kind, points: [], isCrossing: false, isFinished: false, isCancelled: false }
  session = current
  await engine.executeCommandString(COMMAND[kind])
  // 엔진은 취소해도 점을 세 개 넘게 찍었으면 면적을 남김
  if (current.isCancelled && current.points.length > 0) removeMeasurements()
  session = null
  measureDraft.set(null)
  // 점을 하나라도 찍었으면 앞에 잰 것이 지워졌음
  if (current.points.length > 0) changeAnnotation()
}

// 엔진에는 점을 그만 받는 방법이 취소 하나뿐이라, 다 찍고 끝낸 것인지 따로 적어 둠
export function finishMeasuring(): void {
  if (session) session.isFinished = true
  AcApDocManager.instance.curView.editor.cancelActiveInput()
}

export function cancelMeasuring(): void {
  AcApDocManager.instance.curView.editor.cancelActiveInput()
}

function removeMeasurements() {
  const { curView } = AcApDocManager.instance
  for (const { id } of collectMeasurementRecords(curView)) removeMeasurement(curView, id)
  kept = []
  // 새로 잰 것과 달리 지운 것은 엔진이 알리지 않음
  measurement.set(null)
}

export function clearMeasurement(): void {
  removeMeasurements()
  changeAnnotation()
}

export function readMeasurements(): AcApMeasurementRecord[] {
  return collectMeasurementRecords(AcApDocManager.instance.curView)
}

export function placeMeasurements(records: AcApMeasurementRecord[]): void {
  const { curView, curDocument } = AcApDocManager.instance
  for (const record of records) placeMeasurementRecord(curView, curDocument.database, record)
}

// 배치나 배경을 바꾸느라 다시 그릴 때마다 엔진이 잰 것까지 지우기 때문에, 그동안 맡아 두었다가 되돌려 놓음
export function keepMeasurement(): void {
  kept.push(...collectMeasurementRecords(AcApDocManager.instance.curView))
}

export function restoreMeasurement(): void {
  placeMeasurements(kept)
  kept = []
}
