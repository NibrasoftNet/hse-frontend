import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { FileDropZone, FileType } from "@workspace/ui/components/file-drop-zone"

function renderDropZone(
  overrides: Partial<Parameters<typeof FileDropZone>[0]> = {}
) {
  const onFilesChange = vi.fn()
  const props = {
    title: "Evidence files",
    description: "Add supporting documents.",
    maxFileNumber: 2,
    maxFileSize: 5,
    fileTypes: [FileType.PDF],
    files: [],
    onFilesChange,
    ...overrides,
  }

  render(<FileDropZone {...props} />)

  return { onFilesChange, props }
}

describe("FileDropZone", () => {
  it("accepts files dropped into the zone", () => {
    const { onFilesChange } = renderDropZone()
    const file = new File(["pdf"], "evidence.pdf", { type: "application/pdf" })

    fireEvent.drop(
      screen.getByRole("region", { name: "Evidence files drop zone" }),
      {
        dataTransfer: { files: [file] },
      }
    )

    expect(onFilesChange).toHaveBeenCalledWith([file])
  })

  it("enforces file type, size, and file-count limits", async () => {
    const user = userEvent.setup({ applyAccept: false })
    const { onFilesChange } = renderDropZone()
    const input = screen.getByLabelText("Evidence files")
    const first = new File(["1234"], "first.pdf", { type: "application/pdf" })
    const tooLarge = new File(["123456"], "large.pdf", {
      type: "application/pdf",
    })
    const unsupported = new File(["data"], "notes.txt", { type: "text/plain" })
    const second = new File(["12"], "second.pdf", { type: "application/pdf" })
    const third = new File(["12"], "third.pdf", { type: "application/pdf" })

    await user.upload(input, [first, tooLarge, unsupported, second, third])

    expect(onFilesChange).toHaveBeenCalledWith([first, second])
    expect(screen.getByRole("alert")).toHaveTextContent(
      /files must be 5 B or smaller/i
    )
    expect(screen.getByRole("alert")).toHaveTextContent(
      /file type is not supported/i
    )
    expect(screen.getByRole("alert")).toHaveTextContent(/up to 2 files/i)
  })
})
