type Props = { names: string[] }

// 폭이 모자라면 앞쪽만 줄임. 같은 이름의 하위 폴더가 여럿일 수 있어 도면이 든 폴더 이름은 남김
export function PathText({ names }: Props) {
  const parents = names.slice(0, -1).join(' › ')

  return (
    <span className="flex" title={names.join(' › ')}>
      {parents && <span className="min-w-0 truncate">{parents}</span>}
      <span className={parents ? 'max-w-3/5 shrink-0 truncate' : 'truncate'}>
        {parents && <>&nbsp;› </>}
        {names.at(-1)}
      </span>
    </span>
  )
}
