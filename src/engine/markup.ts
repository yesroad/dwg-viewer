import {
  AcApDocManager,
  AcApSettingManager,
  acedInteractionStrategy,
  AcEdPromptStatus,
  getMarkupPresenter,
  getMarkupStore,
  setMarkupDrawColor,
  setMarkupShapeCalloutEnabled,
  type AcApMarkupRecord,
  type AcEditor,
} from '@mlightcad/cad-simple-viewer'
import { AcCmColor, AcDbSystemVariables, AcDbSysVarManager } from '@mlightcad/data-model'
import { AcTrHtmlGroup, AcTrHtmlTransientManager } from '@mlightcad/three-renderer'
import { MARKUP_GUIDES } from '@/constants/markup'
import type { MarkupKind } from '@/types/markup'
import { changeAnnotation, isMarkupShown, markupCount, markupDraft } from './status'

type Session = {
  kind: MarkupKind
  // 받은 점의 수
  points: number
  // 문자 마크업에 입력한 글
  text: string
}

type OverlayItem = Parameters<AcTrHtmlTransientManager['add']>[0]

const COMMAND: Record<MarkupKind, string> = {
  cloud: 'markupcloud',
  arrow: 'markuparrow',
  text: 'markuptext',
  rect: 'markuprect',
  circle: 'markupcircle',
  highlight: 'markuphighlight',
}

// 엔진이 문자를 비우거나 취소할 때 대신 남기는 글
const PLACEHOLDER = 'Note'

// 도면에 흔한 빨강, 노랑과 겹치지 않으면서 검은 바탕과 흰 바탕 어느 쪽에서도 보이는 주황
const COLOR = '#f97316'

let session: Session | null = null

// 다시 그리는 동안 맡아 둔 마크업
let kept: AcApMarkupRecord[] = []

function showDraft(current: Session): string {
  const { kind, points } = current
  const guide = MARKUP_GUIDES[kind][Math.min(points, 1)]
  const hasPanel = acedInteractionStrategy().point.usesSessionChrome
  markupDraft.set({ kind, guide, isTyping: kind === 'text' && points > 0 && !hasPanel, hasPanel })
  return guide
}

// 엔진은 점을 받을 때 getPoint, 원의 크기를 받을 때 getDistance, 휴대폰에서 문자를 받을 때 getString을 부름. 안내를 앱의 문구로 바꾸고 몇 번째 입력인지 셈
function followPrompts(editor: AcEditor) {
  const getPoint = editor.getPoint.bind(editor)
  const getDistance = editor.getDistance.bind(editor)
  const getString = editor.getString.bind(editor)

  editor.getPoint = async (options) => {
    const current = session
    if (!current) return getPoint(options)
    // 구름, 사각형, 원의 첫 점에 엔진이 붙이는 설명선 켜기와 끄기. 설명선을 쓰지 않는 앱
    options.keywords.clear()
    // 직교 모드를 켠 채 저장한 도면에서 두 번째 구석이 첫 구석의 가로나 세로로만 움직여 납작해지는 문제
    options.useBasePoint = false
    options.message = showDraft(current)
    const result = await getPoint(options)
    if (result.status === AcEdPromptStatus.OK) current.points += 1
    showDraft(current)
    return result
  }

  editor.getDistance = async (options) => {
    const current = session
    if (!current) return getDistance(options)
    options.message = showDraft(current)
    const result = await getDistance(options)
    if (result.status === AcEdPromptStatus.OK) current.points += 1
    return result
  }

  editor.getString = async (options) => {
    const current = session
    if (!current) return getString(options)
    // 빈 기본값이 안내 끝에 "<>"로 붙는 것 방지
    options.useDefaultValue = false
    options.message = showDraft(current)
    const result = await getString(options)
    current.text = result.status === AcEdPromptStatus.OK ? (result.stringResult ?? '').trim() : ''
    return result
  }
}

// PC에서는 엔진이 누른 자리에서 바로 글을 받고, 받은 글을 따로 알려 주지 않음
function followTyping(event: Event) {
  if (!session || !(event.target instanceof HTMLElement) || !event.target.isContentEditable) return
  session.text = (event.target.textContent ?? '').trim()
}

function listParts(item: OverlayItem) {
  return item instanceof AcTrHtmlGroup ? [...item.children, ...item.canvases] : [item]
}

// 엔진은 측정 라벨과 마크업 문자를 같은 모양의 요소로 만들고 어느 층인지 적지 않음. engine.css가 층으로 골라 숨기고 막을 수 있게 적어 둠
function tagLayers() {
  const add = AcTrHtmlTransientManager.prototype.add
  AcTrHtmlTransientManager.prototype.add = function (this: AcTrHtmlTransientManager, item: OverlayItem) {
    for (const { element, layer } of listParts(item)) element.dataset.layer = layer
    add.call(this, item)
  }
}

function countMarkups() {
  markupCount.set(getMarkupStore().size)
}

// PC에서 문자를 입력하는 칸. 엔진이 누른 자리에 띄움
function findTextInput(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.ml-html-text-editing[contenteditable]')
}

export function setupMarkup(): void {
  followPrompts(AcApDocManager.instance.curView.editor)
  document.addEventListener('input', followTyping, { capture: true })
  tagLayers()
  // 구름, 사각형, 원을 그린 뒤 지시선과 글을 더 받는 단계. 두 번 눌러 끝내도록 뺌
  setMarkupShapeCalloutEnabled(false)
  setMarkupDrawColor(new AcCmColor().setRGBFromCss(COLOR))
}

export function showMarkups(isShown: boolean): void {
  AcApDocManager.instance.curView.container.toggleAttribute('data-markup-hidden', !isShown)
  isMarkupShown.set(isShown)
}

// 다 그리거나 취소할 때까지 대기
export async function startMarkup(kind: MarkupKind): Promise<void> {
  const engine = AcApDocManager.instance
  AcDbSysVarManager.instance().setVar(AcDbSystemVariables.DYNMODE, 0, engine.curDocument.database)
  // 측정에서 켠 객체 스냅이 남아 점이 가까운 끝점으로 끌려가는 것 방지
  AcApSettingManager.instance.apply({ osnapModes: 0 }, { persist: false })
  showMarkups(true)

  const store = getMarkupStore()
  const before = new Set(store.list().map(({ id }) => id))
  const current: Session = { kind, points: 0, text: '' }
  session = current
  showDraft(current)
  await engine.executeCommandString(COMMAND[kind])
  session = null
  markupDraft.set(null)

  const added = store.list().filter((record) => !before.has(record.id))
  for (const { id, type, text } of added) {
    const isPlaceholder = type === 'text' && text === PLACEHOLDER && current.text !== PLACEHOLDER
    if (isPlaceholder) getMarkupPresenter().unpublish(engine.curView, id)
    // 엔진이 작성자에 넣는 값은 도면을 마지막으로 저장한 사람의 로그인 이름. 마크업을 남긴 사람이 아니고 백업에 실려 나가므로 비움
    else store.updateMeta(id, { author: '' })
  }
  countMarkups()
  if (store.size > before.size) changeAnnotation()
}

// 엔진의 입력 칸은 글쇠로만 끝낼 수 있어 Enter를 보냄. 점을 받는 동안에는 끝낼 것이 없음
export function finishMarkup(): void {
  findTextInput()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
}

export function cancelMarkup(): void {
  const input = findTextInput()
  if (input) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  else AcApDocManager.instance.curView.editor.cancelActiveInput()
}

export function clearMarkups(): void {
  getMarkupPresenter().clearVisuals(AcApDocManager.instance.curView)
  countMarkups()
  changeAnnotation()
}

export function readMarkups(): AcApMarkupRecord[] {
  return getMarkupStore().list()
}

export function placeMarkups(records: AcApMarkupRecord[]): void {
  getMarkupStore().replaceAll(records)
  getMarkupPresenter().republishAll(AcApDocManager.instance.curView)
  countMarkups()
}

// 배치나 배경을 바꾸느라 다시 그릴 때 엔진이 마크업을 화면과 자료에서 함께 지우기 때문에, 그동안 맡아 두었다가 되돌려 놓음
export function keepMarkups(): void {
  kept = getMarkupStore().list()
}

export function restoreMarkups(): void {
  placeMarkups(kept)
  kept = []
}
