import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react'
import { useLocation, useMatch, useNavigate, useSearchParams } from 'react-router'
import { FOLDER_PARAM, ROUTES } from '@/constants/routes'
import type { Folder } from '@/types/folder'
import { toFolderSearch, toSettingsLink } from '../address'

type Removed = { hashes: string[]; folderIds?: string[]; parentId?: string | null }

// 키보드로 누르면 click의 누른 횟수가 0
const isKeyboardClick = (event: MouseEvent) => event.detail === 0

export function useFolderLocation(folders: Folder[]) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const currentHash = useMatch(ROUTES.viewer)?.params.hash
  const scrollRef = useRef<HTMLDivElement>(null)
  const upButtonRef = useRef<HTMLButtonElement>(null)
  const shouldMoveFocusRef = useRef(false)

  const requestedId = searchParams.get(FOLDER_PARAM)
  const folder = folders.find((item) => item.id === requestedId) ?? null
  const folderId = folder?.id ?? null
  const isMissing = requestedId !== null && folder === null

  const enterFolder = (id: string, event: MouseEvent) => {
    shouldMoveFocusRef.current = isKeyboardClick(event)
    void navigate({ search: toFolderSearch(id) }, { state: { isParentBehind: true } })
  }

  const goUp = (event: MouseEvent) => {
    shouldMoveFocusRef.current = isKeyboardClick(event)
    // 들어온 길을 되짚어야 휴대폰의 뒤로 가기가 폴더 한 단계 위로만 감
    if (location.state?.isParentBehind) void navigate(-1)
    else void navigate({ search: toFolderSearch(folder?.parentId ?? null) }, { replace: true })
  }

  // 지운 것이 보고 있던 폴더나 도면이면 남아 있는 자리로 이동
  const leaveRemoved = ({ hashes, folderIds = [], parentId = null }: Removed) => {
    const isDrawingRemoved = currentHash !== undefined && hashes.includes(currentHash)
    const isFolderRemoved = folderId !== null && folderIds.includes(folderId)
    if (!isDrawingRemoved && !isFolderRemoved) return

    const pathname = isDrawingRemoved ? ROUTES.library : location.pathname
    const search = toFolderSearch(isFolderRemoved ? parentId : folderId)
    void navigate({ pathname, search }, { replace: true })
  }

  // 새 목록이 보인 뒤에 옮기면, 그사이에 Tab을 눌러 간 자리에서 포커스를 도로 빼앗는 문제
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo(0, 0)
    if (!shouldMoveFocusRef.current) return

    shouldMoveFocusRef.current = false
    const folderTab = scrollRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
    const target = upButtonRef.current ?? folderTab
    target?.focus()
  }, [folderId])

  // 지운 폴더나 잘못된 주소로 들어오면 맨 위로
  useEffect(() => {
    if (isMissing) void navigate({ search: '' }, { replace: true })
  }, [isMissing, navigate])

  return {
    currentHash,
    folder,
    folderId,
    settingsLink: toSettingsLink(folderId, location),
    scrollRef,
    upButtonRef,
    enterFolder,
    goUp,
    leaveRemoved,
  }
}
