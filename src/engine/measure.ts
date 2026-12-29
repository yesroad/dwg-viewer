import {
  acapSetMeasurementDrawColor,
  AcApDocManager,
  AcApMeasureDistanceEntity,
  AcApSettingManager,
  acedInteractionStrategy,
  AcEdPromptStatus,
  collectMeasurementRecords,
  getMeasurementHistory,
  listLayoutMeasurements,
  subscribeMeasurements,
  type AcApMeasurementRecord,
  type AcEditor,
} from '@mlightcad/cad-simple-viewer'
import {
  AcCmColor,
  AcDbOsnapMode,
  acdbOsnapModesToMask,
  AcDbPlotPaperUnits,
  AcDbSystemVariables,
  AcDbSysVarManager,
} from '@mlightcad/data-model'
import { AcTrViewportView } from '@mlightcad/three-renderer'
import { CROSSING_GUIDE, MEASURE_GUIDES, MEASURE_MIN_POINTS } from '@/constants/measure'
import { MM_PER_INCH } from '@/constants/unit'
import type { Point } from '@/types/engine'
import type { MeasuredShape, Measurement, MeasureKind } from '@/types/measure'
import { getDistance, isCrossing } from '@/utils/measure'
import { keepWalkedBlocks } from './lazyEntities'
import { LINE_COLOR, placePath, placeRecord, readShape } from './measureRecord'
import { changeAnnotation, measureDraft, measurement } from './status'

type GetPoint = AcEditor['getPoint']
type PointOptions = Parameters<GetPoint>[0]

type Session = {
  kind: MeasureKind
  // 찍은 점
  points: Point[]
  // 커서의 자리를 알려 주도록 바꿔 둔 엔진의 미리 보기
  jig?: PointOptions['jig']
  // 방금 누른 자리가 앞의 선을 가로질러 다시 받는 중인지
  isCrossing: boolean
  isFinished: boolean
  isCancelled: boolean
}

const COMMAND: Record<MeasureKind, string> = {
  distance: 'measuredistance',
  path: 'measurecontinuous',
  area: 'measurearea',
}
const SNAP_MODES = acdbOsnapModesToMask([AcDbOsnapMode.EndPoint, AcDbOsnapMode.MidPoint, AcDbOsnapMode.Intersection])

// 같은 자리로 보는 간격. 맞닿은 선의 끝점끼리도 좌표가 조금씩 어긋나 있기 때문
const SAME_SPOT_DISTANCE = 1e-4

// 뷰포트의 끝에 딱 붙은 점이 좌표를 바꾸다 생긴 오차로 밖이 되지 않게 하는 여유
const VIEWPORT_MARGIN = 1e-6

let session: Session | null = null

// 다시 그리는 동안 맡아 둔 측정
let kept: AcApMeasurementRecord[] = []

// 종이 위의 자리를 mm로. 용지 크기가 0인 배치에 적힌 inch는 정하지 않았을 때의 값이라 제외
function toPaperMillimeters(points: Point[]): Point[] {
  const { curView, curDocument } = AcApDocManager.instance
  const layout = curDocument.database.objects.layout.getBtrIdAt(curView.activeLayoutBtrId)
  if (layout?.plotPaperUnits !== AcDbPlotPaperUnits.kInches || layout.plotPaperSize.x === 0) return points
  return points.map(({ x, y }) => ({ x: x * MM_PER_INCH, y: y * MM_PER_INCH }))
}

// 배치의 좌표는 종이 위의 자리라, 그대로 재면 도면에 적힌 치수의 몇십 분의 1로 나옴. 뷰포트 하나 안에서 쟀으면 거기에 비친 모형의 좌표로 바꿈
function toMeasurement({ kind, points }: MeasuredShape): Measurement {
  const { curView } = AcApDocManager.instance
  if (curView.activeLayoutBtrId === curView.modelSpaceBtrId) return { kind, points, isOnPaper: false }
  const [viewport] = [...curView.activeLayoutView.viewportViews]
    .filter(({ viewport: { box } }) => {
      const area = box.clone().expandByScalar(VIEWPORT_MARGIN)
      return points.every((point) => area.containsPoint(point))
    })
    // 겹쳐 있으면 큰 뷰포트 위에 놓인 작은 쪽
    .toSorted((a, b) => a.viewport.width * a.viewport.height - b.viewport.width * b.viewport.height)
  if (!viewport) return { kind, points: toPaperMillimeters(points), isOnPaper: true }
  return { kind, points: points.map((point) => viewport.paperPointToModel(point)), isOnPaper: false }
}

// 지금 배치에 보이는 측정. 한 번에 하나뿐
export function readShownShape(): MeasuredShape | null {
  const record = listLayoutMeasurements(AcApDocManager.instance.curView).at(-1)
  return record ? readShape(record) : null
}

export function readMeasurement(): Measurement | null {
  const shape = readShownShape()
  return shape && toMeasurement(shape)
}

function getGuide({ kind, points, isCrossing: isAskingAgain }: Session): string {
  if (isAskingAgain) return CROSSING_GUIDE
  const guides = MEASURE_GUIDES[kind]
  return guides[Math.min(points.length, guides.length - 1)]
}

function canFinish({ kind, points }: Session): boolean {
  return kind !== 'distance' && points.length >= MEASURE_MIN_POINTS[kind]
}

function showDraft(current: Session, cursor?: Point) {
  const { kind, points } = current
  measureDraft.set({
    ...toMeasurement({ kind, points: cursor ? [...points, cursor] : points }),
    guide: getGuide(current),
    canFinish: canFinish(current),
    hasPanel: acedInteractionStrategy().point.usesSessionChrome,
  })
}

// 엔진의 측정 명령은 점을 하나 받을 때마다 getPoint를 부름. 몇 번째 점인지, 스냅까지 거친 커서가 어디인지, 취소했는지는 여기서만 알 수 있음
function followPrompts(getPoint: GetPoint): GetPoint {
  const askPoint = async (current: Session, options: PointOptions): ReturnType<GetPoint> => {
    const { kind, points } = current
    showDraft(current)
    // 휴대폰의 입력 패널에 보이는 안내와 확인 버튼
    options.message = getGuide(current)
    options.allowNone = canFinish(current)
    const result = await getPoint(options)
    const picked = result.status === AcEdPromptStatus.OK ? result.value : undefined
    const last = points.at(-1)
    // 엔진은 앞의 선을 가로지르는 자리를 누르면 그 점을 빼고 면적을 끝내기 때문
    current.isCrossing = kind === 'area' && picked !== undefined && isCrossing(points, picked)
    // 같은 자리를 두 번 누르면 길이가 0인 구간이 생기기 때문
    const isRepeated = kind === 'path' && !!picked && !!last && getDistance([last, picked]).length < SAME_SPOT_DISTANCE
    return current.isCrossing || isRepeated ? askPoint(current, options) : result
  }

  return async (options) => {
    if (!session) return getPoint(options)
    const current = session
    // 기준점이 있으면 엔진이 선을 한 번 더 그리고, 배치에서 종이 위의 길이를 패널에 적음. 직교 모드를 켠 채 저장한 도면에서는 다음 점이 기준점의 가로나 세로로만 움직여, 비스듬한 거리가 틀리게 나오는 문제
    options.useBasePoint = false
    const { jig } = options
    // 연속 거리는 점을 받을 때마다 같은 미리 보기를 다시 넘기기 때문
    if (jig && jig !== current.jig) {
      current.jig = jig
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
  // 앱에는 실행 취소가 없음. 엔진은 지운 측정을 되살리려고 그리던 판까지 들고 있어, 잴 때마다 화면만 한 판이 하나씩 쌓이는 문제
  getMeasurementHistory().run = (_view, _label, mutate) => mutate()
  // 연속 거리는 구간마다 남기지 않고 다 찍은 뒤 한 번에 남기는 방식
  const { commit } = AcApMeasureDistanceEntity.prototype
  AcApMeasureDistanceEntity.prototype.commit = function (view, db) {
    if (session?.kind !== 'path') commit.call(this, view, db)
  }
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
  await keepWalkedBlocks(engine.curDocument.database, () => engine.executeCommandString(COMMAND[kind]))
  // 엔진은 취소해도 점을 세 개 넘게 찍었으면 면적을 남김
  if (current.isCancelled && current.points.length > 0) removeMeasurements()
  else if (kind === 'path' && canFinish(current)) placePath(current.points)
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
  for (const { id } of collectMeasurementRecords(curView)) curView.htmlTransientManager.remove(id)
  kept = []
}

export function clearMeasurement(): void {
  removeMeasurements()
  changeAnnotation()
}

export function readMeasurements(): AcApMeasurementRecord[] {
  return collectMeasurementRecords(AcApDocManager.instance.curView)
}

export function placeMeasurements(records: AcApMeasurementRecord[]): void {
  for (const record of records) placeRecord(record)
}

// 배치나 배경을 바꾸느라 다시 그릴 때마다 엔진이 잰 것까지 지우기 때문에, 그동안 맡아 두었다가 되돌려 놓음
export function keepMeasurement(): void {
  kept.push(...collectMeasurementRecords(AcApDocManager.instance.curView))
}

export function restoreMeasurement(): void {
  placeMeasurements(kept)
  kept = []
}
