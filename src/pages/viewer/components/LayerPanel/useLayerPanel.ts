import { useState } from 'react'
import { switchLayers } from '@/engine/layer'
import { layerList } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import { searchByName } from '@/utils/searchName'

export function useLayerPanel() {
  const layers = useEngineState(layerList)

  const [searchText, setSearchText] = useState('')

  const isSearching = searchText.trim() !== ''
  const shownLayers = searchByName(layers, searchText)

  // 찾는 중에는 보이는 것만. 안 보이는 레이어까지 함께 꺼지지 않게
  const switchShown = (isOn: boolean) =>
    switchLayers(
      shownLayers.map((layer) => layer.name),
      isOn,
    )

  return {
    totalCount: layers.length,
    onCount: layers.filter((layer) => layer.isOn).length,
    shownLayers,
    isSearching,
    searchText,
    setSearchText,
    switchShown,
  }
}
