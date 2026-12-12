import { useState } from 'react'
import { PiPaperPlaneRightFill } from 'react-icons/pi'
import { useSelector } from 'react-redux'
import Avatar from './Avatar'

const TEXT_MAX = 500

// Field for a new comment: my avatar, the input, the send button.
// Used under every post and at the bottom of the comments window.
// onSend(text) must return a promise; the field is cleared only when it succeeds,
// and the cursor stays in the field, so the next comment can be written at once.
function CommentForm({ id, onSend, inputRef, autoFocus = false }) {
  const me = useSelector((state) => state.user.user)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)

  const hasText = text.trim().length > 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!hasText || sending) return
    try {
      setSending(true)
      await onSend(text.trim())
      setText('')
    } catch {
      // the error is already shown by onSend; the text stays so it can be sent again
    } finally {
      setSending(false)
      inputRef?.current?.focus()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full items-center gap-3">
      <span className="shrink-0 [&>*]:size-8! [&>*]:text-sm!">
        <Avatar user={me} size="sm" />
      </span>
      <div className="flex h-11 min-w-0 flex-1 items-center rounded-full bg-base-200 pr-1.5 pl-4 transition-shadow focus-within:ring-2 focus-within:ring-primary/60">
        <label htmlFor={id} className="sr-only">
          Izoh yozing
        </label>
        <input
          ref={inputRef}
          id={id}
          type="text"
          autoComplete="off"
          autoFocus={autoFocus}
          maxLength={TEXT_MAX}
          placeholder="Izoh yozing"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-base-content/50"
        />
        {/* always here: grey while the field is empty, lime when there is text */}
        <button
          key={hasText || sending ? 'ready' : 'empty'}
          type="submit"
          disabled={!hasText || sending}
          aria-label="Izohni yuborish"
          className={`grid size-8 shrink-0 place-items-center rounded-full transition-[transform,background-color,color] ${
            hasText || sending
              ? 'home-send-in bg-primary text-primary-content hover:scale-105 active:scale-95'
              : 'cursor-not-allowed bg-base-300 text-base-content/40'
          }`}
        >
          <PiPaperPlaneRightFill className={sending ? 'home-send-fly' : ''} aria-hidden="true" />
        </button>
      </div>
    </form>
  )
}

export default CommentForm
