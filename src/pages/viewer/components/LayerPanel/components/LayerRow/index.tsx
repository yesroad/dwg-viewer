import { useId } from 'react'
import { ListRow } from '@/components/common/ListRow'
import { switchLayers } from '@/engine/layer'
import { Checkbox } from '@/pages/viewer/components/Checkbox'
import type { DrawingLayer } from '@/types/engine'

type Props = { layer: DrawingLayer }

export function LayerRow({ layer: { name, color, isOn, objectCount } }: Props) {
  const checkboxId = useId()

  return (
    <ListRow
      render={(props) => <label htmlFor={checkboxId} {...props} />}
      title={name}
      leading={
        <span
          className="size-4 shrink-0 rounded-full border border-input dense:size-3"
          style={{ backgroundColor: color }}
        />
      }
      label={<span className="font-medium">{name}</span>}
      trailing={
        <>
          <span className="text-sm text-muted-foreground tabular-nums">{objectCount.toLocaleString('ko-KR')}</span>
          <Checkbox
            id={checkboxId}
            aria-label={name}
            checked={isOn}
            onChange={(event) => switchLayers([name], event.target.checked)}
          />
        </>
      }
    />
  )
}
