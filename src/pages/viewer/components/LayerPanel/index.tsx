import { SearchField } from '@/components/common/SearchField'
import { StateMessage } from '@/components/common/StateMessage'
import { Button } from '@/components/ui/button'
import { LayerRow } from './components/LayerRow'
import { useLayerPanel } from './useLayerPanel'

export function LayerPanel() {
  const { totalCount, onCount, shownLayers, isSearching, searchText, setSearchText, switchShown } = useLayerPanel()
  const scope = isSearching ? '결과' : '전체'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SearchField
        label="레이어 이름 검색"
        value={searchText}
        onChange={setSearchText}
        className="mx-gutter my-1 dense:mx-3 dense:mt-3"
      />
      <div className="flex shrink-0 items-center justify-between pr-2 pl-gutter dense:pr-1">
        <output className="text-xs text-muted-foreground tabular-nums">
          {isSearching ? `검색 결과 ${shownLayers.length}개` : `${totalCount}개 중 ${onCount}개 켜짐`}
        </output>
        <span className="flex">
          <Button variant="link" size="sm" className="px-3 dense:px-2" onClick={() => switchShown(true)}>
            {scope} 켜기
          </Button>
          <Button variant="link" size="sm" className="px-3 dense:px-2" onClick={() => switchShown(false)}>
            {scope} 끄기
          </Button>
        </span>
      </div>
      {/* 찾은 개수에 따라 휴대폰의 시트가 줄어들면 검색 칸이 화면 키보드 뒤로 내려가므로, 높이는 전체 개수로 고정 */}
      <div
        className="min-h-0 shrink grow overflow-y-auto"
        style={{ flexBasis: `calc(${totalCount} * var(--spacing-row))` }}
      >
        <ul>
          {shownLayers.map((layer) => (
            <li key={layer.name}>
              <LayerRow layer={layer} />
            </li>
          ))}
        </ul>
        {shownLayers.length === 0 && (
          <StateMessage
            title="검색 결과가 없어요"
            description="레이어 이름의 일부만 입력해도 찾아요."
            className="py-12"
          />
        )}
      </div>
    </div>
  )
}
