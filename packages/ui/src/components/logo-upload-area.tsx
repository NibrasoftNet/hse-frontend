import * as React from "react"
import { ImageSquareIcon } from "@phosphor-icons/react"
import { cn } from "cn"

type LogoUploadAreaProps = {
  id: string
  label: string
  description: string
  imageUrl?: string | null
  fileName?: string
  disabled?: boolean
  inputRef?: React.Ref<HTMLInputElement>
  onChange: React.ChangeEventHandler<HTMLInputElement>
}

export function LogoUploadArea({
  id,
  label,
  description,
  imageUrl,
  fileName,
  disabled,
  inputRef,
  onChange,
}: LogoUploadAreaProps) {
  return (
    <div className="grid gap-2">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        aria-label={label}
        aria-describedby={`${id}-description`}
        className="peer sr-only"
        disabled={disabled}
        onChange={onChange}
      />
      <label
        htmlFor={id}
        className={cn(
          "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dotted border-muted-foreground/40 bg-muted/20 px-4 py-6 text-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 hover:border-primary/60 hover:bg-muted/40",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="size-16 rounded-md border bg-background object-contain p-1"
          />
        ) : (
          <ImageSquareIcon
            aria-hidden="true"
            className="size-8 text-muted-foreground"
          />
        )}
        <span className="max-w-full truncate text-sm font-medium">
          {fileName ??
            (imageUrl
              ? "Click to replace the current logo"
              : "Click to upload a logo")}
        </span>
        <span
          id={`${id}-description`}
          className="text-xs text-muted-foreground"
        >
          {description}
        </span>
      </label>
    </div>
  )
}
