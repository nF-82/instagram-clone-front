import { useEffect, useRef, useState } from 'react'
import { PiArrowClockwise, PiChatCircleDots, PiHeart, PiHeartFill, PiTrash, PiX } from 'react-icons/pi'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { useApi } from '../hooks/useApi'
import { timeAgo } from '../utils/timeAgo'
import Avatar from './Avatar'
import Carousel from './Carousel'
import CommentForm from './CommentForm'

// how long the "leaving" animation of a deleted comment takes
const LEAVE_MS = 280

// small avatar (Avatar has no "xs" size, so the wrapper makes it smaller)
function SmallAvatar({ user }) {
  return (
    <span className="shrink-0 [&>*]:size-8! [&>*]:text-sm!">
      <Avatar user={user} size="sm" />
    </span>
  )
}

// Comments window, like on Instagram.
// Computers: photo on the left, author + caption + comments + like + field on the right.
// Phones: a sheet from the bottom without the photo.
// The like lives in PostCard, so the card and this window always show the same state.
// onCommentAdded(comment) / onCommentDeleted(id): keep the card's count and list in step.
function CommentsModal({ post, images, liked, likes, onToggleLike, onShowLikes, onCommentAdded, onCommentDeleted, focusInput, onClose }) {
  const me = useSelector((state) => state.user.user)
  const api = useApi()
  const dialog = useRef(null)
  const input = useRef(null)
  const list = useRef(null)

  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newIds, setNewIds] = useState(() => new Set())
  const [leavingIds, setLeavingIds] = useState(() => new Set())
  const [likeKey, setLikeKey] = useState(0)

  const author = post.user
  const isMyPost = author._id === me._id

  const load = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await api(`/comments/post/${post._id}`)
      setComments(data.comments)
    } catch (error) {
      if (!error.silent) setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  // the window is created when it opens: show it, load the comments
  useEffect(() => {
    // in development React runs this twice: open the window only once
    if (!dialog.current.open) dialog.current.showModal()
    if (focusInput) input.current?.focus()
    load()
  }, [])

  // the page behind does not scroll while the window is open
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  const sendComment = async (text) => {
    try {
      const data = await api(`/comments/post/${post._id}`, { method: 'POST', body: { text } })
      setComments((old) => [...old, data.comment])
      setNewIds((old) => new Set(old).add(data.comment._id))
      onCommentAdded(data.comment)
      // scroll only the list (not the window) down to the new comment
      requestAnimationFrame(() => {
        if (list.current) list.current.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
      })
    } catch (error) {
      if (!error.silent) toast.error(error.message)
      throw error
    }
  }

  const deleteComment = async (comment) => {
    setLeavingIds((old) => new Set(old).add(comment._id))
    try {
      await api(`/comments/${comment._id}`, { method: 'DELETE' })
      // let the leaving animation finish, then remove it from the list
      setTimeout(() => {
        setComments((old) => old.filter((item) => item._id !== comment._id))
        onCommentDeleted(comment._id)
      }, LEAVE_MS)
    } catch (error) {
      setLeavingIds((old) => {
        const updated = new Set(old)
        updated.delete(comment._id)
        return updated
      })
      if (!error.silent) toast.error(error.message)
    }
  }

  const handleLike = () => {
    if (!liked) setLikeKey((key) => key + 1)
    onToggleLike()
  }

  return (
    <dialog
      ref={dialog}
      className="modal modal-bottom md:modal-middle"
      aria-labelledby={`comments-title-${post._id}`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      {/* fixed height; the one row is minmax(0, 1fr), so a long list can never push the field out */}
      <div className="modal-box grid h-[85dvh] max-h-none w-full max-w-5xl grid-rows-[minmax(0,1fr)] overflow-hidden p-0 md:h-[min(88dvh,760px)] md:grid-cols-[minmax(0,1.2fr)_minmax(22rem,1fr)]">
        {/* photo: computers only */}
        <div className="hidden min-h-0 bg-black md:block">
          <Carousel
            images={images}
            fit="contain"
            alt={post.caption ? post.caption.slice(0, 120) : `${author.username} posti`}
            onDoubleClick={() => !liked && handleLike()}
            className="size-full"
          />
        </div>

        {/* right side: header / list (scrolls) / like / field */}
        <div className="flex min-h-0 min-w-0 flex-col">
          <header className="relative flex shrink-0 items-center gap-3 border-b border-base-300 px-4 py-3">
            {/* phones: handle of the sheet */}
            <span className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-base-300 md:hidden" aria-hidden="true" />
            <span className="hidden md:block">
              <Avatar user={author} size="sm" />
            </span>
            <h2 id={`comments-title-${post._id}`} className="min-w-0 flex-1 truncate font-semibold max-md:pt-2 max-md:text-center">
              <span className="md:hidden">Izohlar</span>
              <span className="hidden md:inline">{author.username}</span>
            </h2>
            <button type="button" onClick={onClose} aria-label="Yopish" className="btn btn-ghost btn-sm btn-circle text-xl">
              <PiX aria-hidden="true" />
            </button>
          </header>

          <div ref={list} className="home-no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            {post.caption && (
              <div className="mb-5 flex items-start gap-3">
                <SmallAvatar user={author} />
                <div className="min-w-0 pt-0.5">
                  <p className="whitespace-pre-line break-words text-sm leading-snug">
                    <span className="mr-1.5 font-medium">{author.username}</span>
                    {post.caption}
                  </p>
                  <time dateTime={post.createdAt} className="text-xs text-base-content/50">
                    {timeAgo(post.createdAt)}
                  </time>
                </div>
              </div>
            )}

            {loading && (
              <ul className="flex flex-col gap-5" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <li key={n} className="flex animate-pulse items-start gap-3">
                    <span className="size-8 shrink-0 rounded-full bg-base-300" />
                    <span className="flex flex-1 flex-col gap-2 pt-1">
                      <span className="h-2.5 w-3/4 rounded bg-base-300" />
                      <span className="h-2.5 w-14 rounded bg-base-300" />
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {!loading && error && (
              <div className="flex flex-col items-start gap-3 text-sm">
                <p className="text-error">{error}</p>
                <button type="button" className="btn btn-sm btn-outline" onClick={load}>
                  <PiArrowClockwise aria-hidden="true" />
                  Qayta urinish
                </button>
              </div>
            )}

            {!loading && !error && comments.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-base-200 text-3xl text-base-content/70">
                  <PiChatCircleDots aria-hidden="true" />
                </span>
                <p className="mt-2 font-medium">Hali izoh yo'q</p>
                <p className="text-sm text-base-content/60">Birinchi bo'lib fikr bildiring</p>
              </div>
            )}

            {!loading && !error && comments.length > 0 && (
              <ul className="flex flex-col gap-1">
                {comments.map((comment, index) => {
                  const canDelete = isMyPost || comment.user._id === me._id
                  return (
                    <li
                      key={comment._id}
                      style={{ '--delay': `${Math.min(index, 8) * 35}ms` }}
                      className={`home-comment group -mx-2 flex items-start gap-3 rounded-field px-2 py-2 ${
                        newIds.has(comment._id) ? 'home-comment-new' : 'home-comment-enter'
                      } ${leavingIds.has(comment._id) ? 'home-comment-leave' : ''}`}
                    >
                      <SmallAvatar user={comment.user} />
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="break-words text-sm leading-snug">
                          <span className="mr-1.5 font-medium">{comment.user.username}</span>
                          {comment.text}
                        </p>
                        <time dateTime={comment.createdAt} className="text-xs text-base-content/50">
                          {timeAgo(comment.createdAt)}
                        </time>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteComment(comment)}
                          disabled={leavingIds.has(comment._id)}
                          aria-label={`${comment.user.username} izohini o'chirish`}
                          className="btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-error focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                        >
                          <PiTrash aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {/* like + date */}
          <div className="shrink-0 border-t border-base-300 px-4 pt-2 pb-3">
            <div className="-ml-2 flex items-center">
              <button
                type="button"
                onClick={handleLike}
                aria-pressed={liked}
                aria-label={liked ? 'Likeni olib tashlash' : 'Like bosish'}
                className="btn btn-ghost btn-sm btn-circle text-2xl"
              >
                <span key={likeKey} className={`grid place-items-center ${likeKey > 0 ? 'home-like-pop' : ''}`}>
                  {liked ? <PiHeartFill className="text-error" aria-hidden="true" /> : <PiHeart aria-hidden="true" />}
                </span>
              </button>
              {likes > 0 ? (
                <button
                  type="button"
                  onClick={onShowLikes}
                  className="text-sm font-medium hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4"
                  aria-live="polite"
                >
                  {likes} ta yoqtirish
                </button>
              ) : (
                <p className="text-sm font-medium" aria-live="polite">
                  Birinchi bo'lib yoqtiring
                </p>
              )}
            </div>
            <time dateTime={post.createdAt} className="text-xs text-base-content/50">
              {timeAgo(post.createdAt)}
            </time>
          </div>

          {/* new comment: always at the bottom */}
          <div className="shrink-0 border-t border-base-300 px-4 py-3">
            <CommentForm id={`modal-comment-${post._id}`} onSend={sendComment} inputRef={input} />
          </div>
        </div>
      </div>

      {/* click outside the window closes it */}
      <div className="modal-backdrop bg-black/60" onClick={onClose} aria-hidden="true" />
    </dialog>
  )
}

export default CommentsModal
