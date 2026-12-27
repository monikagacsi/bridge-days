export function Flag({ code }: { code: string }) {
  return (
    // Tiny local SVGs: next/image would add work and no benefit.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="flag"
      src={`${process.env.NEXT_PUBLIC_BASE_PATH}/flags/${code.toLowerCase()}.svg`}
      alt=""
      width={24}
      height={18}
      loading="lazy"
    />
  )
}
