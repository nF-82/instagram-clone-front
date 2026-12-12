import { useEffect, useRef, useState } from 'react'

// "Are you sure?" window instead of the browser's confirm().
// Render it only while it is needed: {asking && <ConfirmDialog ... />}
// onConfirm may be async: the button shows a spinner until it finishes.
function ConfirmDialog({ title, text, confirmLabel = "O'chirish", onConfirm, onCancel }) {
  const dialog = useRef(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // in development React runs this twice: open the window only once
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  const confirm = async () => {
    try {
      setBusy(true)
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => {
    if (!busy) onCancel()
  }

  return (
    <dialog
      ref={dialog}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
      // Esc / keys inside this window must not reach the story viewer behind it
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="modal-box max-w-sm">
        <h2 id="confirm-title" className="text-lg font-semibold">
          {title}
        </h2>
        {text && <p className="mt-2 text-base-content/70">{text}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={cancel} disabled={busy}>
            Bekor qilish
          </button>
          <button type="button" className="btn btn-error" onClick={confirm} disabled={busy}>
            {busy && <span className="loading loading-spinner loading-sm" />}
            {confirmLabel}
          </button>
        </div>
      </div>
      <div className="modal-backdrop bg-black/50" onClick={cancel} aria-hidden="true" />
    </dialog>
  )
}

export default ConfirmDialog
