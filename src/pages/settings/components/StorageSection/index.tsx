import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { isInstalledApp } from '@/services/appInstall'
import { getDevice } from '@/services/device'
import type { Drawing } from '@/types/drawing'
import type { Folder } from '@/types/folder'
import { formatFileSize } from '@/utils/format'
import { BackupRows } from '../BackupRows'
import { ClearLibraryDialog } from '../ClearLibraryDialog'
import { useStorageSection } from './useStorageSection'

type Props = {
  drawings: Drawing[]
  folders: Folder[]
  freeSpace: number | null
  lastBackupAt: string | null
}

export function StorageSection({ drawings, folders, freeSpace, lastBackupAt }: Props) {
  const { isEmpty, contents, isClearOpen, openClearDialog, closeClearDialog, handleCleared } = useStorageSection(
    drawings,
    folders,
  )

  const totalSize = drawings.reduce((sum, drawing) => sum + drawing.size, 0)
  // 아이폰과 아이패드의 홈 화면 앱은 브라우저와 따로 저장하고, 앱을 지우면 자료도 지움
  const isKeptInApp = getDevice() === 'ios' && isInstalledApp()

  return (
    <section>
      <div className="px-gutter pt-2 pb-1">
        <h2 className="text-xs font-medium text-muted-foreground">이 기기에 저장된 도면</h2>
        <p className="text-3xl leading-tight font-bold tracking-tight tabular-nums">
          {drawings.length}개, {formatFileSize(totalSize)}
        </p>
        {freeSpace !== null && (
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            약 {formatFileSize(freeSpace)} 더 저장할 수 있어요
          </p>
        )}
      </div>
      <BackupRows drawings={drawings} isEmpty={isEmpty} lastBackupAt={lastBackupAt} />
      <ListRow
        label="저장된 도면 전체 삭제"
        trailing={<RowCaret />}
        disabled={isEmpty}
        className="disabled:pointer-events-none disabled:opacity-50"
        onClick={openClearDialog}
      />
      <p className="max-w-[600px] px-gutter py-2 text-xs text-muted-foreground">
        {isKeptInApp
          ? '이 앱에만 보관해요. 다른 기기나 다른 사람에게는 보이지 않아요. 홈 화면에서 앱을 지우면 함께 지워지니 백업 파일은 다른 곳에 보관해 주세요.'
          : '이 기기의 브라우저에만 보관해요. 다른 기기나 다른 사람에게는 보이지 않아요. 브라우저 데이터를 지우면 함께 지워지니 백업 파일은 다른 곳에 보관해 주세요.'}
      </p>
      <ClearLibraryDialog
        contents={contents}
        isOpen={isClearOpen}
        onClose={closeClearDialog}
        onCleared={handleCleared}
      />
    </section>
  )
}
