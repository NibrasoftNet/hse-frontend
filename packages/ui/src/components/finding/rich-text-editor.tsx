"use client"

import * as React from "react"
import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"

/**
 * The tags a user may keep in a finding description. Everything else is
 * removed before the value reaches the API.
 */
const ALLOWED_TAGS = new Set([
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "P",
  "BR",
  "UL",
  "OL",
  "LI",
  "SPAN",
  "DIV",
])

const ALLOWED_ATTRIBUTES = new Set(["style", "class"])

/**
 * Removes every tag and attribute that is not on the allow list.
 *
 * The editor is a controlled `contentEditable` surface, so the sanitiser also
 * drops event handlers, `javascript:` URLs, and style declarations that could
 * break out of the surrounding layout.
 */
export function sanitizeRichText(html: string): string {
  if (typeof window === "undefined" || !html) {
    return ""
  }

  const parsed = new DOMParser().parseFromString(html, "text/html")
  const container = document.createElement("div")

  const rebuild = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      container.appendChild(document.createTextNode(node.textContent ?? ""))
      return
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return
    }

    const element = node as Element
    const tag = element.tagName.toUpperCase()
    const children = Array.from(element.childNodes)

    if (!ALLOWED_TAGS.has(tag)) {
      // Keep the readable text of a disallowed wrapper but drop the element.
      children.forEach(rebuild)
      return
    }

    const clean = document.createElement(tag)
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase()
      if (!ALLOWED_ATTRIBUTES.has(name)) continue
      if (name === "style" && /url\s*\(|expression\s*\(/i.test(attribute.value)) {
        continue
      }
      clean.setAttribute(name, attribute.value)
    }

    children.forEach(rebuild)
    container.appendChild(clean)
  }

  parsed.body.childNodes.forEach(rebuild)

  return container.innerHTML
}

type RichTextEditorProps = {
  id: string
  label: string
  value: string
  onChange: (html: string) => void
  placeholder?: string
  required?: boolean
  invalid?: boolean
  describedBy?: string
  disabled?: boolean
  rows?: number
}

export function RichTextEditor({
  id,
  label,
  value,
  onChange,
  placeholder,
  required,
  invalid,
  describedBy,
  disabled,
  rows = 5,
}: RichTextEditorProps) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [focused, setFocused] = React.useState(false)

  // Keep the surface in sync when the parent resets or loads a draft.
  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    if (element.innerHTML !== value) {
      element.innerHTML = value ?? ""
    }
  }, [value])

  const runCommand = (command: string) => {
    if (disabled) return
    ref.current?.focus()
    document.execCommand(command)
    onChange(sanitizeRichText(ref.current?.innerHTML ?? ""))
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault()
    const text = event.clipboardData.getData("text/plain")
    document.execCommand("insertText", false, text)
    onChange(sanitizeRichText(ref.current?.innerHTML ?? ""))
  }

  const toolbar = [
    { command: "bold", label: "Bold", text: "B" },
    { command: "italic", label: "Italic", text: "I" },
    { command: "insertUnorderedList", label: "Bulleted list", text: "•" },
    { command: "insertOrderedList", label: "Numbered list", text: "1." },
  ]

  return (
    <div className="group/field flex w-full flex-col gap-2">
      <label
        htmlFor={id}
        className="group-data-[disabled=true]:opacity-50 flex w-fit items-center gap-2 text-sm leading-snug font-medium"
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        ) : null}
      </label>

      <div
        className={cn(
          "border-input flex flex-col rounded-none border",
          invalid && "border-destructive",
          focused && "border-ring ring-ring/50 ring-1",
        )}
      >
        <div className="border-border bg-muted/40 flex items-center gap-1 border-b p-1">
          {toolbar.map((item) => (
            <Button
              key={item.command}
              type="button"
              size="sm"
              variant="ghost"
              aria-label={item.label}
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => runCommand(item.command)}
              className="h-7 min-w-7 px-2"
            >
              {item.text}
            </Button>
          ))}
        </div>
        <div
          id={id}
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          contentEditable={!disabled}
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={(event) =>
            onChange(sanitizeRichText(event.currentTarget.innerHTML))
          }
          onPaste={handlePaste}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ minHeight: `${rows * 1.5}rem` }}
          className="text-foreground w-full px-2.5 py-2 text-sm outline-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]"
        />
      </div>
    </div>
  )
}
