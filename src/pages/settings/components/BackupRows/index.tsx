import { ShareNetworkIcon } from '@phosphor-icons/react'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Button } from '@/components/ui/button'
import type { Drawing } from '@/types/drawing'
import { formatDate, formatFileSize } from '@/utils/format'
import { ImportBackupDialog } from '../ImportBackupDialog'
import { useBackupRows } from './hooks/useBackupRows'

type Props = {
  drawings: Drawing[]
  // 도면도 폴더도 없으면 백업할 것이 없음
  isEmpty: boolean
  lastBackupAt: string | null
}

export function BackupRows({ drawings, isEmpty, lastBackupAt }: Props) {
  const {
    isExporting,
    isOpening,
    save,
    share,
    inputRef,
    opened,
    isDialogOpen,
    pickFile,
    handleFileChange,
    closeDialog,
  } = useBackupRows()

  const size = drawings.reduce((sum, drawing) => sum + drawing.size + (drawing.thumbnail?.size ?? 0), 0)
  const lastBackup = lastBackupAt ? `마지막 백업 ${formatDate(lastBackupAt)}` : '아직 백업하지 않았어요'
  const summary = isEmpty ? '백업할 도면이 없어요' : `약 ${formatFileSize(size)}, ${lastBackup}`
  const isDisabled = isEmpty || isExporting

  return (
    <>
      <ListRow
        isStatic
        label="백업 내보내기"
        description={isExporting ? '백업 파일을 만드는 중이에요' : summary}
        trailing={
          <span className="flex shrink-0 gap-1">
            {share && (
              <Button variant="secondary" size="icon" aria-label="백업 공유" disabled={isDisabled} onClick={share}>
                <ShareNetworkIcon />
              </Button>
            )}
            <Button variant="secondary" size="sm" aria-label="백업 저장" disabled={isDisabled} onClick={save}>
              저장
            </Button>
          </span>
        }
      />
      <ListRow
        label="백업 가져오기"
        description={isOpening ? '백업 파일을 확인하는 중이에요' : '백업 파일에서 없는 것만 추가해요'}
        trailing={<RowCaret />}
        disabled={isOpening}
        className="disabled:pointer-events-none disabled:opacity-50"
        onClick={pickFile}
      />
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        aria-label="백업 파일"
        hidden
        onChange={(event) => void handleFileChange(event)}
      />
      {opened && (
        <ImportBackupDialog
          key={opened.name + opened.backup.exportedAt}
          opened={opened}
          isOpen={isDialogOpen}
          onClose={closeDialog}
        />
      )}
    </>
  )
}
