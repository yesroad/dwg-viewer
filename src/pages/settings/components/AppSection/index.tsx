import { Help } from '@/components/common/Help'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { SOURCE_CODE_URL } from '@/constants/app'
import { isAndroidApp, isInstalledApp } from '@/services/appInstall'
import { getDevice } from '@/services/device'
import { formatDate } from '@/utils/format'
import { AndroidAppRow } from '../AndroidAppRow'
import { InstallRow } from '../InstallRow'
import { LicenseRow } from '../LicenseRow'
import { LinkRow } from '../LinkRow'
import { SectionTitle } from '../SectionTitle'

export function AppSection() {
  return (
    <section>
      <SectionTitle>앱</SectionTitle>
      <Help trigger={<ListRow label="도움말" trailing={<RowCaret />} />} />
      {!isInstalledApp() && <InstallRow />}
      {getDevice() === 'android' && !isAndroidApp() && <AndroidAppRow />}
      <LinkRow href={SOURCE_CODE_URL} label="소스 코드" description="GPL-3.0" />
      <LicenseRow />
      <ListRow
        isStatic
        label="버전"
        trailing={
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {import.meta.env.APP_VERSION} ({formatDate(import.meta.env.BUILT_AT)})
          </span>
        }
      />
      <p className="max-w-[600px] px-gutter py-2 text-xs text-muted-foreground">
        파일은 기기 안에서만 처리하고 서버로 보내지 않아요. DWG는 Autodesk의 파일 형식이며 이 앱은 Autodesk와
        관계없어요.
      </p>
    </section>
  )
}
