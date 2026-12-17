"use client"

import { useState } from "react"
import type { ComponentProps } from "react"
import { Eye, EyeSlash } from "@phosphor-icons/react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

type PasswordInputProps = Omit<ComponentProps<typeof InputGroupInput>, "type">

export function PasswordInput({ id, disabled, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <InputGroup>
      <InputGroupInput
        id={id}
        type={visible ? "text" : "password"}
        disabled={disabled}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls={id}
          aria-pressed={visible}
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <EyeSlash aria-hidden="true" />
          ) : (
            <Eye aria-hidden="true" />
          )}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

export function PasswordRequirements() {
  return (
    <p className="text-xs text-muted-foreground">
      Use 8–128 characters, including at least one uppercase letter, one
      lowercase letter, and one special character.
    </p>
  )
}
