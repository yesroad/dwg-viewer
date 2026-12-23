import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Sheet } from '@/components/common/Sheet'
import { LICENSES } from '@/constants/licenses'
import { useLicenseRow } from './useLicenseRow'

const TITLE = '오픈소스 라이선스'

export function LicenseRow() {
  const { isOpen, setIsOpen } = useLicenseRow()

  return (
    <Sheet
      title={TITLE}
      wideAs="window"
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      trigger={<ListRow label={TITLE} trailing={<RowCaret />} />}
    >
      <dl className="min-h-0 flex-1 overflow-y-auto px-gutter py-1 dense:py-2">
        {LICENSES.map(({ name, license }) => (
          <div key={name} className="flex items-baseline justify-between gap-4 py-1.5 dense:py-1">
            <dt className="min-w-0">{name}</dt>
            <dd className="shrink-0 text-sm text-muted-foreground">{license}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  )
}
