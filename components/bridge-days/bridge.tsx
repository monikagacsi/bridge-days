"use client"

import { useEffect, useRef } from "react"
import { createBridge } from "@/lib/bridge/engine"

type Props = { painted: boolean; animate: boolean }

export function Bridge({ painted, animate }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const bridge = useRef<ReturnType<typeof createBridge>>(null)

  useEffect(() => {
    if (!canvas.current) return
    bridge.current = createBridge(canvas.current)
    return () => bridge.current?.destroy()
  }, [])

  useEffect(() => {
    if (painted) bridge.current?.paint(animate)
    else bridge.current?.grey()
  }, [painted, animate])

  return <canvas ref={canvas} className="bridge" aria-hidden />
}
