import { PlusIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { NavLink } from 'react-router'
import { Help } from '@/components/common/Help'
import { SearchField } from '@/components/common/SearchField'
import { Tabs } from '@/components/common/Tabs'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatFileSize } from '@/utils/format'
import { DropHint } from './components/DropHint'
import { FolderPath } from './components/FolderPath'
import { LibraryDialogs } from './components/LibraryDialogs'
import { LibraryList } from './components/LibraryList'
import { useLibraryPage } from './hooks/useLibraryPage'

const LIST_ID = 'library-list'

const HEADER_BUTTON = 'px-3 aria-[current=page]:text-foreground dense:px-2'

const LIBRARY_TABS = [
  { id: 'folder', label: '폴더' },
  { id: 'recent', label: '최근' },
] as const

export function LibraryPage() {
  const {
    drawings,
    folders,
    location,
    list,
    picker,
    dialogState,
    actions,
    isAdding,
    isDragging,
    handleEnterFolder,
    handleReopen,
    handleDrawingsRemoved,
    handleFolderRemoved,
  } = useLibraryPage()
  const { folder, folderId, currentHash, settingsLink, scrollRef, upButtonRef, goUp } = location
  const { query, setQuery, tab, setTab, view, rows } = list
  const { inputRef, accept, pickFiles, handleFileChange } = picker
  const { dialog, isOpen, openCount, closeDialog } = dialogState

  const totalSize = drawings.reduce((sum, drawing) => sum + drawing.size, 0)

  return (
    <section aria-label="도면 목록" className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <header className="flex items-end justify-between px-gutter pt-5 pb-3 dense:items-center dense:pt-3 dense:pb-1">
          <h1 className="text-2xl leading-tight font-bold tracking-tight dense:font-semibold dense:tracking-normal">
            도면
            {drawings.length > 0 && (
              <span className="ml-1.5 text-sm font-medium text-muted-foreground tabular-nums max-lg:hidden">
                {drawings.length}
              </span>
            )}
          </h1>
          <div className="-mr-3 flex dense:-mr-2">
            <Help
              trigger={
                <Button variant="link" size="sm" className={HEADER_BUTTON}>
                  도움말
                </Button>
              }
            />
            <NavLink {...settingsLink} className={cn(buttonVariants({ variant: 'link', size: 'sm' }), HEADER_BUTTON)}>
              설정
            </NavLink>
          </div>
        </header>
        <SearchField
          label="도면, 폴더 이름 검색"
          value={query}
          onChange={setQuery}
          className="mx-gutter mb-2 lg:mx-3"
        />
        <Tabs label="목록 보기" tabs={LIBRARY_TABS} value={tab} panelId={LIST_ID} onChange={setTab} />
        <div id={LIST_ID} role="tabpanel" aria-label={tab === 'folder' ? '폴더' : '최근'}>
          {view === 'folder' && folder && (
            <FolderPath folder={folder} folders={folders} upButtonRef={upButtonRef} onUp={goUp} />
          )}
          <LibraryList
            view={view}
            rows={rows}
            folders={folders}
            drawings={drawings}
            folderId={folderId}
            currentHash={currentHash}
            actions={actions}
            onEnterFolder={handleEnterFolder}
          />
          {drawings.length > 0 && (
            <p className="px-gutter py-4 text-xs text-muted-foreground">
              이 기기에 도면 {drawings.length}개({formatFileSize(totalSize)})를 저장했어요. 원본 파일은 따로 보관해
              주세요.
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 border-t px-gutter pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-3">
        <input ref={inputRef} type="file" multiple hidden accept={accept} onChange={handleFileChange} />
        <Button
          disabled={isAdding}
          className="w-full lg:bg-secondary lg:text-secondary-foreground lg:hover:bg-border lg:active:bg-border"
          onClick={() => pickFiles()}
        >
          <PlusIcon />
          {isAdding ? '추가하는 중이에요' : '파일 열기'}
        </Button>
        <p className="text-center text-2xs text-muted-foreground pointer-coarse:hidden">
          파일을 끌어다 놓아도 돼요. 기기 안에서만 처리해요.
        </p>
      </div>
      {isDragging && <DropHint />}
      {dialog && (
        <LibraryDialogs
          key={openCount}
          dialog={dialog}
          isOpen={isOpen}
          folders={folders}
          drawings={drawings}
          onClose={closeDialog}
          onReopen={handleReopen}
          onDrawingsRemoved={handleDrawingsRemoved}
          onFolderRemoved={handleFolderRemoved}
        />
      )}
    </section>
  )
}
