import { useEffect, useRef, useState } from 'react'
import { PiArrowClockwise, PiHeartFill, PiUsers, PiX } from 'react-icons/pi'
import Avatar from './Avatar'

// Window with a list of people: who liked a post, who saw my story.
// load(): async, returns [{ user, liked? }]. "liked" adds a small red heart.
// Render it only while it is needed: {open && <PeopleModal ... />}
function PeopleModal({ title, load, emptyText, onClose }) {
  const dialog = useRef(null)
  const [people, setPeople] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchPeople = async () => {
    try {
      setLoading(true)
      setError('')
      setPeople(await load())
    } catch (error) {
      if (!error.silent) setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // in development React runs this twice: open the window only once
    if (!dialog.current.open) dialog.current.showModal()
    fetchPeople()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby="people-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // keys inside this window must not reach the story viewer behind it
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="modal-box flex max-h-[70dvh] max-w-sm flex-col p-0">
        <header className="relative flex shrink-0 items-center justify-center border-b border-base-300 px-12 py-3.5">
          <h2 id="people-title" className="font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="btn btn-ghost btn-sm btn-circle absolute top-1/2 right-2 -translate-y-1/2 text-xl"
          >
            <PiX aria-hidden="true" />
          </button>
        </header>

        <div className="home-no-scrollbar min-h-40 flex-1 overflow-y-auto px-4 py-3">
          {loading && (
            <ul className="flex flex-col gap-4 py-1" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <li key={n} className="flex animate-pulse items-center gap-3">
                  <span className="size-11 rounded-full bg-base-300" />
                  <span className="flex flex-col gap-2">
                    <span className="h-3 w-28 rounded bg-base-300" />
                    <span className="h-2.5 w-20 rounded bg-base-300" />
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!loading && error && (
            <div className="flex flex-col items-start gap-3 py-2 text-sm">
              <p className="text-error">{error}</p>
              <button type="button" className="btn btn-sm btn-outline" onClick={fetchPeople}>
                <PiArrowClockwise aria-hidden="true" />
                Qayta urinish
              </button>
            </div>
          )}

          {!loading && !error && people.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-base-content/60">
              <PiUsers className="text-3xl" aria-hidden="true" />
              <p className="text-sm">{emptyText}</p>
            </div>
          )}

          {!loading && !error && people.length > 0 && (
            <ul className="flex flex-col">
              {people.map(({ user, liked }, index) => (
                <li
                  key={user._id}
                  style={{ '--delay': `${Math.min(index, 8) * 35}ms` }}
                  className="home-comment-enter flex items-center gap-3 py-2"
                >
                  <span className="relative shrink-0 [&>*:first-child]:size-11! [&>*:first-child]:text-base!">
                    <Avatar user={user} size="sm" />
                    {liked && (
                      <span className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full border-2 border-base-100 bg-error text-[0.6rem] text-white">
                        <PiHeartFill aria-label="yoqtirgan" />
                      </span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{user.username}</p>
                    <p className="truncate text-sm text-base-content/60">{user.fullName}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="modal-backdrop bg-black/50" onClick={onClose} aria-hidden="true" />
    </dialog>
  )
}

export default PeopleModal
