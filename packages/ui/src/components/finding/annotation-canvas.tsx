"use client"

import * as React from "react"
import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"
import type { AnnotationStroke, AnnotationValue } from "./types"

export type { AnnotationStroke, AnnotationValue }

type AnnotationCanvasProps = {
  /** The object URL or remote URL of the image the marks are drawn on. */
  imageUrl: string
  alt: string
  value: AnnotationValue
  onChange: (value: AnnotationValue) => void
  disabled?: boolean
}

/**
 * Draws freehand marks over an evidence photograph. The strokes are kept as
 * coordinates so the annotation can be stored with the attachment and
 * redrawn later at any size.
 */
export function AnnotationCanvas({
  imageUrl,
  alt,
  value,
  onChange,
  disabled,
}: AnnotationCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const drawing = React.useRef(false)
  const current = React.useRef<AnnotationStroke | null>(null)
  const [color, setColor] = React.useState('#dc2626')

  const redraw = React.useCallback(
    (strokes: AnnotationStroke[]) => {
      const canvas = canvasRef.current
      const context = canvas?.getContext("2d")
      if (!canvas || !context) return
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.lineCap = "round"
      context.lineJoin = "round"

      for (const stroke of strokes) {
        if (stroke.points.length === 0) continue
        context.strokeStyle = stroke.color
        context.lineWidth = stroke.width
        context.beginPath()
        context.moveTo(stroke.points[0]!.x, stroke.points[0]!.y)
        for (const point of stroke.points.slice(1)) {
          context.lineTo(point.x, point.y)
        }
        context.stroke()
      }
    },
    [],
  )

  React.useEffect(() => {
    redraw(value.strokes)
  }, [value.strokes, redraw])

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const bounds = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    }
  }

  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    drawing.current = true
    canvas.setPointerCapture(event.pointerId)
    const { x, y } = pointFromEvent(event)
    current.current = { points: [{ x, y }], color, width: 3 }
    onChange({ ...value, strokes: [...value.strokes, current.current] })
  }

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !current.current || disabled) return
    const { x, y } = pointFromEvent(event)
    current.current.points.push({ x, y })
    onChange({ ...value, strokes: [...value.strokes] })
  }

  const stop = () => {
    drawing.current = false
    current.current = null
  }

  const clear = () => onChange({ strokes: [] })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Mark colour:</span>
        {['#dc2626', '#2563eb', '#16a34a', '#f59e0b'].map((option) => (
          <button
            key={option}
            type="button"
            aria-label={`Use ${option} annotation colour`}
            aria-pressed={color === option}
            disabled={disabled}
            onClick={() => setColor(option)}
            className={cn(
              "size-5 rounded-full border-2",
              color === option ? "border-foreground" : "border-transparent",
            )}
            style={{ backgroundColor: option }}
          />
        ))}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled}
          onClick={clear}
          className="ml-auto"
        >
          Clear annotations
        </Button>
      </div>

      <div className="relative inline-block max-w-full overflow-hidden border">
        {/* The photograph is the base layer; the canvas holds the marks. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt={alt} className="block max-h-[420px] w-auto" />
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          role="img"
          aria-label={`Annotation layer for ${alt}`}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerLeave={stop}
          className="absolute inset-0 size-full touch-none"
        />
      </div>
    </div>
  )
}
