import { WarningCircleIcon } from "@phosphor-icons/react"

export function Warning({ children }: { children: string }) {
  return (
    <p className="warning">
      <WarningCircleIcon weight="fill" size={26} aria-hidden />
      <span>{children}</span>
    </p>
  )
}
