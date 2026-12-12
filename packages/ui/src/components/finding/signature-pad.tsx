"use client"

import * as React from "react"
import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

export type SignatureValue = {
  /** A PNG data URL of the drawn or uploaded signature, or `null`. */
  dataUrl: string | null
  /** The typed signer name, used when the signature is not drawn. */
  typed: string
}

type SignaturePadProps = {
  id: string
  label: string
  value: SignatureValue
  onChange: (value: SignatureValue) => void
  invalid?: boolean
  describedBy?: string
  disabled?: boolean
}

/**
 * Captures an electronic signature either by drawing it on a canvas or by
 * typing the signer's name. The drawn form is stored as a PNG data URL so it
 * can travel with the lifecycle action that requires it.
 */
export function SignaturePad({
  id,
  label,
  value,
  onChange,
  invalid,
  describedBy,
  disabled,
}: SignaturePadProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const drawing = React.useRef(false)
  const [mode, setMode] = React.useState<"draw" | "type">(
    value.dataUrl ? "draw" : "type",
  )

  const clearCanvas = React.useCallback(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return
    context.clearRect(0, 0, canvas.width, canvas.height)
  }, [])

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const bounds = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    }
  }

  const startDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    drawing.current = true
    canvas.setPointerCapture(event.pointerId)
    const { x, y } = pointFromEvent(event)
    context.beginPath()
    context.moveTo(x, y)
    context.lineWidth = 2
    context.lineCap = "round"
    context.strokeStyle = "#0f172a"
  }

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || disabled) return
    const context = canvasRef.current?.getContext("2d")
    if (!context) return
    const { x, y } = pointFromEvent(event)
    context.lineTo(x, y)
    context.stroke()
  }

  const stopDrawing = () => {
    if (!drawing.current) return
    drawing.current = false
    const canvas = canvasRef.current
    if (!canvas) return
    onChange({ ...value, dataUrl: canvas.toDataURL("image/png") })
  }

  const clear = () => {
    clearCanvas()
    onChange({ dataUrl: null, typed: value.typed })
  }

  // An uploaded signature image is read into a data URL so the same value
  // shape carries both the drawn and the uploaded signature.
  const handleUpload = (file: File | undefined) => {
    if (!file || disabled) return
    if (!file.type.startsWith("image/")) {
      onChange({ ...value, dataUrl: null })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result === "string") {
        onChange({ ...value, dataUrl: result })
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="group/field flex w-full flex-col gap-2">
      <Label htmlFor={id} className="flex w-fit items-center gap-2 text-sm font-medium">
        {label}
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      </Label>

      <div
        className={cn(
          "border-input flex flex-col rounded-none border",
          invalid && "border-destructive",
        )}
      >
        <div className="border-border bg-muted/40 flex items-center gap-2 border-b p-1 text-xs">
          <Button
            type="button"
            size="sm"
            variant={mode === "draw" ? "secondary" : "ghost"}
            disabled={disabled}
            onClick={() => setMode("draw")}
          >
            Draw signature
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "type" ? "secondary" : "ghost"}
            disabled={disabled}
            onClick={() => setMode("type")}
          >
            Type signature
          </Button>
          <label
            htmlFor={`${id}-upload`}
            className={cn(
              "hover:bg-accent hover:text-accent-foreground inline-flex h-8 cursor-pointer items-center rounded-none px-2 text-xs font-medium",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            Upload signature
          </label>
          <input
            id={`${id}-upload`}
            type="file"
            accept="image/*"
            disabled={disabled}
            aria-label={`${label} image file`}
            onChange={(event) => {
              handleUpload(event.target.files?.[0])
              event.target.value = ""
            }}
            className="sr-only"
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={clear}
            className="ml-auto"
          >
            Clear
          </Button>
        </div>

        {mode === "draw" ? (
          <canvas
            ref={canvasRef}
            width={480}
            height={140}
            role="img"
            aria-label={`${label} drawing area`}
            aria-describedby={describedBy}
            onPointerDown={startDrawing}
            onPointerMove={draw}
            onPointerUp={stopDrawing}
            onPointerLeave={stopDrawing}
            className="w-full touch-none bg-white"
          />
        ) : (
          <div className="p-2">
            <Input
              id={id}
              value={value.typed}
              disabled={disabled}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              placeholder="Type the full name of the signer"
              onChange={(event) =>
                onChange({ ...value, typed: event.target.value, dataUrl: null })
              }
            />
          </div>
        )}
      </div>

      {mode === "draw" ? (
        <Input
          id={`${id}-typed`}
          value={value.typed}
          disabled={disabled}
          aria-label={`${label} signer name`}
          placeholder="Full name of the signer"
          onChange={(event) =>
            onChange({ ...value, typed: event.target.value })
          }
        />
      ) : null}
    </div>
  )
}
