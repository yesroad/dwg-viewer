import { useThumbnail } from './useThumbnail'

type Props = { image: Blob }

export function Thumbnail({ image }: Props) {
  const { showImage } = useThumbnail(image)

  return <img ref={showImage} alt="" className="size-full object-cover" />
}
