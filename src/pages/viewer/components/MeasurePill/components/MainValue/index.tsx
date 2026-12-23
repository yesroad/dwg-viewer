type Props = { value: string; unit: string }

// 측정값에서 가장 크게 보이는 숫자
export function MainValue({ value, unit }: Props) {
  return (
    <span>
      <b className="text-3xl leading-none font-bold text-foreground">{value}</b> {unit}
    </span>
  )
}
