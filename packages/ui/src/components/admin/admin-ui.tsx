"use client"

import * as React from "react"
import { useForm } from "@tanstack/react-form"
import type { z } from "zod"

import { Button } from "@workspace/ui/components/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { PasswordInput } from "@workspace/ui/components/forms/password-input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Textarea } from "@workspace/ui/components/textarea"
import { usePermission } from "@workspace/hse/use-permissions"

/** Shows a confirmation before running a potentially destructive action. */
export function ConfirmActionButton({
  onConfirm,
  label,
  title,
  description,
  confirmLabel,
  cancelLabel = "Keep editing",
  size = "default",
  variant = "outline",
  disabled = false,
}: {
  onConfirm: () => void
  label: string
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  size?: "default" | "sm"
  variant?: React.ComponentProps<typeof Button>["variant"]
  disabled?: boolean
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        size={size}
        variant={variant}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              setOpen(false)
              onConfirm()
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Confirms before leaving an edit form and discarding unsaved changes. */
export function ConfirmCancelEditButton({ onConfirm }: { onConfirm: () => void }) {
  return (
    <ConfirmActionButton
      label="Cancel edit"
      title="Discard your edits?"
      description="Unsaved changes will be lost. Do you want to cancel editing?"
      confirmLabel="Discard edits"
      onConfirm={onConfirm}
    />
  )
}
import type { AppPermissions } from "@workspace/hse/permissions"

/**
 * The shared administrative building blocks.
 *
 * Every screen of the three frontends that manages platform data is built
 * from these components, so the authorization rule, the form behaviour and the
 * table layout are the same everywhere:
 *
 * - `PermissionGate` and `AuthorizedRoute` decide with Better Auth's
 *   organization access control whether a member may see a screen or an
 *   action.
 * - `PermissionForm` runs a TanStack Form validated by a Zod schema and
 *   renders every control with the shadcn Field components.
 * - `AdminTable` renders the listings with the shadcn Table components.
 */

/**
 * Renders its children only when the member role holds the permission.
 *
 * The permission is evaluated with Better Auth's organization plugin, so the
 * check always agrees with the API.
 */
export function PermissionGate({
  permissions,
  fallback = null,
  children,
}: {
  permissions: AppPermissions
  fallback?: React.ReactNode
  children: React.ReactNode
}) {
  const { allowed, resolved } = usePermission(permissions)

  if (!resolved || !allowed) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

/** The header of an administrative screen. */
export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  )
}

/** A column of `AdminTable`. */
export type AdminColumn<TRow> = {
  key: string
  header: React.ReactNode
  render: (row: TRow) => React.ReactNode
  className?: string
}

export function AdminPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-end gap-3 pt-3">
      <span className="text-muted-foreground text-sm">
        Page {currentPage} of {totalPages}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Previous
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Next
      </Button>
    </div>
  )
}

/**
 * The listing table.
 *
 * The rows come from a TanStack Query, so the component also reports the
 * loading and the empty state of that query.
 */
export function AdminTable<TRow>({
  columns,
  rows,
  getRowId,
  caption,
  emptyMessage = "Nothing to show yet.",
  loading = false,
  footer,
}: {
  columns: Array<AdminColumn<TRow>>
  rows: TRow[]
  getRowId?: (row: TRow) => string
  caption?: React.ReactNode
  emptyMessage?: React.ReactNode
  loading?: boolean
  footer?: React.ReactNode
}) {
  return (
    <Table>
      {caption ? <TableCaption>{caption}</TableCaption> : null}
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column.key} className={column.className}>
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={columns.length}
              className="text-muted-foreground py-6 text-center"
            >
              {loading ? "Loading…" : emptyMessage}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row, index) => (
            <TableRow key={getRowId ? getRowId(row) : index}>
              {columns.map((column) => (
                <TableCell key={column.key} className={column.className}>
                  {column.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
      {footer ? <TableFooter>{footer}</TableFooter> : null}
    </Table>
  )
}

/**
 * A labelled control.
 *
 * The label, the description and the validation message use the shadcn Field
 * components, so a form reports its errors the same way everywhere.
 */
export function AdminField({
  label,
  htmlFor,
  description,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: React.ReactNode
  htmlFor?: string
  description?: React.ReactNode
  /** An alias of `description`, kept for the screens written before. */
  hint?: React.ReactNode
  error?: React.ReactNode
  required?: boolean
  className?: string
  children: React.ReactNode
}) {
  const message = description ?? hint

  return (
    <Field className={className} data-invalid={error ? "true" : undefined}>
      <FieldLabel htmlFor={htmlFor}>
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        ) : null}
      </FieldLabel>
      {children}
      {message ? <FieldDescription>{message}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

/** The submit and cancel buttons of a form. */
export function AdminFormActions({
  submitLabel = "Save",
  submitPending = false,
  disabled = false,
  onCancel,
  cancelLabel = "Cancel",
}: {
  submitLabel?: string
  submitPending?: boolean
  disabled?: boolean
  onCancel?: () => void
  cancelLabel?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="submit" disabled={disabled || submitPending}>
        {submitPending ? "Saving…" : submitLabel}
      </Button>
      {onCancel ? (
        <Button type="button" variant="outline" onClick={onCancel}>
          {cancelLabel}
        </Button>
      ) : null}
    </div>
  )
}

/** The kind of control a form field renders. */
export type PermissionFormFieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "checkbox"
  | "checkbox-group"

/** The description of one control of a `PermissionForm`. */
export type PermissionFormField = {
  name: string
  label: React.ReactNode
  description?: React.ReactNode
  placeholder?: string
  type?: PermissionFormFieldType
  options?: Array<{ value: string; label: React.ReactNode }>
  required?: boolean
  disabled?: boolean
  autoComplete?: string
  rows?: number
  className?: string
}

/**
 * The form API handed to the extra controls of a `PermissionForm`.
 *
 * The specification of a form covers the usual controls. A screen that needs
 * a control bound to another field (a role that depends on the organization,
 * for example) receives the form and renders that control itself.
 */
export type PermissionFormApi = {
  Field: React.ComponentType<any>
  Subscribe: React.ComponentType<any>
  setFieldValue: (name: string, value: unknown) => void
  state: { values: Record<string, unknown> }
}

export type PermissionFormProps<TValues extends Record<string, unknown>> = {
  /** The Zod schema validating the values. */
  schema: z.ZodType<TValues>
  /** The controls of the form. */
  fields: PermissionFormField[]
  /** The initial values of the form. */
  defaultValues: TValues
  /** The Better Auth permission required to submit the form. */
  permissions: AppPermissions
  submitLabel?: string
  /** The pending state of the mutation that saves the values. */
  submitPending?: boolean
  onSubmit: (values: TValues) => Promise<unknown> | unknown
  onCancel?: () => void
  /** Extra controls, for the fields a plain specification cannot express. */
  children?: (form: PermissionFormApi) => React.ReactNode
  className?: string
}

/**
 * The form of the administrative screens.
 *
 * The form is a TanStack Form validated by the Zod schema, every control is a
 * shadcn Field, and the whole form is protected by a Better Auth permission:
 * a member without the permission neither sees the form nor can submit it.
 */
export function PermissionForm<TValues extends Record<string, unknown>>({
  schema,
  fields,
  defaultValues,
  permissions,
  submitLabel,
  submitPending = false,
  onSubmit,
  onCancel,
  children,
  className,
}: PermissionFormProps<TValues>) {
  const { allowed, resolved } = usePermission(permissions)

  const form = useForm({
    defaultValues: defaultValues as never,
    validators: {
      onChange: schema as never,
      onSubmit: schema as never,
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value as TValues)
    },
  })

  if (!resolved || !allowed) {
    return null
  }

  return (
    <form
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        {fields.map((spec) => (
          <form.Field key={spec.name} name={spec.name as never}>
            {(field) => {
              const errors = (field.state.meta.errors ??
                []) as Array<{ message?: string } | undefined>
              const message = errors[0]?.message

              return (
                <AdminField
                  className={spec.className}
                  label={spec.label}
                  htmlFor={spec.name}
                  description={spec.description}
                  error={message}
                  required={spec.required}
                >
                  <PermissionFormControl
                    spec={spec}
                    value={field.state.value as never}
                    invalid={Boolean(message)}
                    onBlur={field.handleBlur}
                    onChange={(value) => field.handleChange(value as never)}
                  />
                </AdminField>
              )
            }}
          </form.Field>
        ))}

        {children ? children(form as unknown as PermissionFormApi) : null}

        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting] as const}
        >
          {([canSubmit, isSubmitting]) => (
            <AdminFormActions
              submitLabel={submitLabel}
              submitPending={submitPending || isSubmitting}
              disabled={!canSubmit}
              onCancel={onCancel}
            />
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}

/** The control of one form field. */
function PermissionFormControl({
  spec,
  value,
  invalid,
  onBlur,
  onChange,
}: {
  spec: PermissionFormField
  value: unknown
  invalid: boolean
  onBlur: () => void
  onChange: (value: unknown) => void
}) {
  const type = spec.type ?? "text"

  if (type === "select") {
    return (
      <Select
        value={typeof value === "string" ? value : null}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <SelectTrigger id={spec.name} className="w-full">
          <SelectValue placeholder={spec.placeholder ?? "Select an option"} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {(spec.options ?? []).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    )
  }

  if (type === "textarea") {
    return (
      <Textarea
        id={spec.name}
        rows={spec.rows ?? 3}
        value={typeof value === "string" ? value : ""}
        placeholder={spec.placeholder}
        disabled={spec.disabled}
        aria-invalid={invalid}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  }

  if (type === "checkbox") {
    return (
      <input
        id={spec.name}
        type="checkbox"
        className="size-4 accent-primary"
        checked={Boolean(value)}
        disabled={spec.disabled}
        aria-invalid={invalid}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.checked)}
      />
    )
  }

  if (type === "checkbox-group") {
    const selected = Array.isArray(value) ? (value as string[]) : []

    return (
      <div
        id={spec.name}
        className="flex flex-col gap-2"
        role="group"
        aria-label={typeof spec.label === "string" ? spec.label : undefined}
      >
        {(spec.options ?? []).map((option) => {
          const checked = selected.includes(option.value)

          return (
            <label
              key={option.value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={checked}
                disabled={spec.disabled}
                onBlur={onBlur}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...selected, option.value]
                      : selected.filter((entry) => entry !== option.value),
                  )
                }
              />
              {option.label}
            </label>
          )
        })}
      </div>
    )
  }

  if (type === "password") {
    return (
      <PasswordInput
        id={spec.name}
        value={value === undefined || value === null ? "" : String(value)}
        placeholder={spec.placeholder}
        autoComplete={spec.autoComplete}
        minLength={8}
        maxLength={128}
        disabled={spec.disabled}
        aria-invalid={invalid}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  }

  return (
    <Input
      id={spec.name}
      type={type}
      value={value === undefined || value === null ? "" : String(value)}
      placeholder={spec.placeholder}
      autoComplete={spec.autoComplete}
      disabled={spec.disabled}
      aria-invalid={invalid}
      onBlur={onBlur}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
