"use client"

import * as React from "react"
import { UploadSimpleIcon, XIcon } from "@phosphor-icons/react"
import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"

export enum FileType {
  IMAGE = ".jpg,.jpeg,.png,.gif,.webp,.avif,.heic",
  PDF = ".pdf",
  WORD = ".doc,.docx",
  EXCEL = ".xls,.xlsx",
  POWERPOINT = ".ppt,.pptx",
}

type FileDropZoneProps = {
  title: string
  description: string
  maxFileNumber: number
  maxFileSize: number
  fileTypes: FileType[]
  files: File[]
  onFilesChange: (files: File[]) => void
  disabled?: boolean
}

function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`
  return `${(size / (1024 * 1024)).toFixed(0)} MB`
}

function isSameFile(left: File, right: File): boolean {
  return (
    left.name === right.name &&
    left.size === right.size &&
    left.lastModified === right.lastModified
  )
}

export function FileDropZone({
  title,
  description,
  maxFileNumber,
  maxFileSize,
  fileTypes,
  files,
  onFilesChange,
  disabled = false,
}: FileDropZoneProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const [errors, setErrors] = React.useState<string[]>([])
  const inputId = `file-drop-zone-${React.useId()}`
  const extensions = fileTypes.flatMap((fileType) =>
    fileType.split(",").map((extension) => extension.trim().toLowerCase())
  )

  const addFiles = (selectedFiles: FileList | File[]) => {
    if (disabled) return

    const nextFiles = [...files]
    const nextErrors: string[] = []

    for (const file of Array.from(selectedFiles)) {
      if (nextFiles.some((existing) => isSameFile(existing, file))) continue

      if (
        !extensions.some((extension) =>
          file.name.toLowerCase().endsWith(extension)
        )
      ) {
        nextErrors.push(`${file.name}: this file type is not supported.`)
        continue
      }

      if (file.size > maxFileSize) {
        nextErrors.push(
          `${file.name}: files must be ${formatFileSize(maxFileSize)} or smaller.`
        )
        continue
      }

      if (nextFiles.length >= maxFileNumber) {
        nextErrors.push(`You can attach up to ${maxFileNumber} files.`)
        break
      }

      nextFiles.push(file)
    }

    if (nextFiles.length !== files.length) onFilesChange(nextFiles)
    setErrors(nextErrors)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    addFiles(event.dataTransfer.files)
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{title}</Label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        multiple={maxFileNumber > 1}
        accept={extensions.join(",")}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          addFiles(event.currentTarget.files ?? [])
          event.currentTarget.value = ""
        }}
      />
      <div
        role="region"
        aria-label={`${title} drop zone`}
        aria-describedby={`${inputId}-description`}
        aria-disabled={disabled}
        onDragEnter={(event) => {
          event.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center gap-3 border-2 border-dashed px-4 py-8 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-border",
          disabled && "opacity-50"
        )}
      >
        <UploadSimpleIcon aria-hidden="true" className="text-muted-foreground" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Drop files here</p>
          <p
            id={`${inputId}-description`}
            className="text-xs text-muted-foreground"
          >
            {description}
          </p>
          <p className="text-xs text-muted-foreground">
            Up to {maxFileNumber} files · {formatFileSize(maxFileSize)} maximum
            per file
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <UploadSimpleIcon data-icon="inline-start" aria-hidden="true" />
          Browse files
        </Button>
      </div>

      {errors.length > 0 ? (
        <ul
          role="alert"
          className="flex flex-col gap-1 text-xs text-destructive"
        >
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      {files.length > 0 ? (
        <ul aria-label="Selected files" className="flex flex-col gap-2">
          {files.map((file) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="flex items-center gap-2 border border-border px-3 py-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatFileSize(file.size)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
                onClick={() => {
                  onFilesChange(
                    files.filter((selected) => !isSameFile(selected, file))
                  )
                  setErrors([])
                }}
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
