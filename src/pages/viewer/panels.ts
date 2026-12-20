import { LayerPanel } from './components/LayerPanel'

export type PanelId = 'layers'

export const PANELS = [{ id: 'layers', label: '레이어', Panel: LayerPanel }] as const
