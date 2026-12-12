import { useRef, useState } from 'react'
import { PiChatCircle, PiDotsThreeBold, PiHeart, PiHeartFill, PiTrash } from 'react-icons/pi'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { useApi } from '../hooks/useApi'
import { timeAgo } from '../utils/timeAgo'
import Avatar from './Avatar'
import Carousel from './Carousel'
import CommentForm from './CommentForm'
import CommentsModal from './CommentsModal'
import ConfirmDialog from './ConfirmDialog'
import PeopleModal from './PeopleModal'

// long captions are cut, "davomi" shows the rest
const CAPTION_LIMIT = 140

// One post in the feed: author, photo, like and comment buttons, caption,
// a field for a quick comment. All comments open in their own window (CommentsModal).
// Double tap (double click) on the photo likes it, like on Instagram.
function PostCard({ post, isNew = false, onDeleted }) {
  const me = useSelector((state) => state.user.user)
  const api = useApi()

  const [liked, setLiked] = useState(() => post.likes.some((id) => id === me._id))
  const [likes, setLikes] = useState(post.likes.length)
  const [liking, setLiking] = useState(false)
  const [popKey, setPopKey] = useState(0)
  const [bursts, setBursts] = useState([])
  const [showFullCaption, setShowFullCaption] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0)
  // comments I wrote under this card now: shown under the caption, like on Instagram
  const [myComments, setMyComments] = useState([])
  const [askDelete, setAskDelete] = useState(false)
  const [showLikes, setShowLikes] = useState(false)
  const burstId = useRef(0)
  const cardInput = useRef(null)
  // null = comments window closed; { focus } = open, focus the field or not
  const [commentsWindow, setCommentsWindow] = useState(null)

  const author = post.user
  const isMine = author._id === me._id
  const caption = post.caption || ''
  const longCaption = caption.length > CAPTION_LIMIT
  // carousel photos; old posts have only "image"
  const images = post.images?.length ? post.images : [post.image]

  const loadLikes = async () => {
    const data = await api(`/posts/${post._id}/likes`)
    return data.users.map((user) => ({ user }))
  }

  const toggleLike = async () => {
    if (liking) return
    const wasLiked = liked

    // show the change at once, the server answer comes a bit later
    setLiked(!wasLiked)
    setLikes((count) => count + (wasLiked ? -1 : 1))
    if (!wasLiked) setPopKey((key) => key + 1)

    try {
      setLiking(true)
      const data = await api(`/posts/${post._id}/like`, { method: 'POST' })
      setLiked(data.liked)
      setLikes(data.likes)
    } catch (error) {
      // put it back as it was
      setLiked(wasLiked)
      setLikes((count) => count + (wasLiked ? 1 : -1))
      if (!error.silent) toast.error(error.message)
    } finally {
      setLiking(false)
    }
  }

  // double tap: always a like (never removes it), and a heart over the photo
  const handleDoubleClick = () => {
    burstId.current += 1
    const id = burstId.current
    setBursts((list) => [...list, id])
    setTimeout(() => setBursts((list) => list.filter((item) => item !== id)), 950)
    if (!liked) toggleLike()
  }

  const deletePost = async () => {
    try {
      setDeleting(true)
      const data = await api(`/posts/${post._id}`, { method: 'DELETE' })
      toast.success(data.message)
      setAskDelete(false)
      onDeleted(post._id)
    } catch (error) {
      if (!error.silent) toast.error(error.message)
      setDeleting(false)
    }
  }

  // comment from the field under the card
  const sendComment = async (text) => {
    try {
      const data = await api(`/comments/post/${post._id}`, { method: 'POST', body: { text } })
      handleCommentAdded(data.comment)
    } catch (error) {
      if (!error.silent) toast.error(error.message)
      throw error
    }
  }

  const handleCommentAdded = (comment) => {
    setCommentsCount((value) => value + 1)
    setMyComments((list) => [...list, comment])
  }

  const handleCommentDeleted = (commentId) => {
    setCommentsCount((value) => Math.max(0, value - 1))
    setMyComments((list) => list.filter((item) => item._id !== commentId))
  }

  return (
    <article className={`${isNew ? 'home-post-new' : ''} ${deleting ? 'opacity-50' : ''}`}>
      {/* author */}
      <header className="flex items-center gap-3 pb-3">
        <Avatar user={author} size="sm" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-medium">{author.username}</p>
          <p className="truncate text-sm text-base-content/60">
            <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
          </p>
        </div>

        {isMine && (
          <div className="dropdown dropdown-end">
            <button
              type="button"
              tabIndex={0}
              className="btn btn-ghost btn-sm btn-circle text-xl"
              aria-label="Post amallari"
            >
              <PiDotsThreeBold aria-hidden="true" />
            </button>
            <ul tabIndex={0} className="menu dropdown-content z-10 mt-1 w-44 rounded-box border border-base-300 bg-base-100 p-1.5 shadow-lg">
              <li>
                <button type="button" className="text-error" onClick={() => setAskDelete(true)} disabled={deleting}>
                  <PiTrash aria-hidden="true" />
                  O'chirish
                </button>
              </li>
            </ul>
          </div>
        )}
      </header>

      {/* photos: swipe between them, double tap to like */}
      <Carousel
        images={images}
        alt={caption ? caption.slice(0, 120) : `${author.username} posti`}
        onDoubleClick={handleDoubleClick}
        className="aspect-[4/5] rounded-box bg-base-200"
      >
        {bursts.map((id) => (
          <span key={id} className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
            <span className="home-burst-ring absolute size-32 rounded-full border-4 border-primary" />
            <PiHeartFill className="home-burst-heart relative text-8xl text-white drop-shadow-[0_4px_18px_rgb(0_0_0/0.35)]" />
          </span>
        ))}
      </Carousel>

      {/* like, comment, caption, comments */}
      <div className="pt-2">
        <div className="-ml-1.5 flex items-center">
          <button
            type="button"
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label={liked ? 'Likeni olib tashlash' : 'Like bosish'}
            className="btn btn-ghost btn-sm btn-circle text-2xl"
          >
            <span key={popKey} className={`grid place-items-center ${popKey > 0 ? 'home-like-pop' : ''}`}>
              {liked ? <PiHeartFill className="text-error" aria-hidden="true" /> : <PiHeart aria-hidden="true" />}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setCommentsWindow({ focus: true })}
            aria-label="Izohlar"
            className="btn btn-ghost btn-sm btn-circle text-2xl"
          >
            <PiChatCircle aria-hidden="true" />
          </button>
        </div>

        {/* the number of likes opens the list of people who liked */}
        {likes > 0 ? (
          <button
            type="button"
            onClick={() => setShowLikes(true)}
            className="mt-1 text-sm font-medium hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4"
            aria-live="polite"
          >
            {likes} ta yoqtirish
          </button>
        ) : (
          <p className="mt-1 text-sm font-medium" aria-live="polite">
            Birinchi bo'lib yoqtiring
          </p>
        )}

        {caption && (
          <p className="mt-1.5 max-w-prose whitespace-pre-line break-words">
            <span className="mr-1.5 font-medium">{author.username}</span>
            {longCaption && !showFullCaption ? `${caption.slice(0, CAPTION_LIMIT).trimEnd()}…` : caption}
            {longCaption && !showFullCaption && (
              <button
                type="button"
                className="ml-1 text-base-content/60 hover:text-base-content"
                onClick={() => setShowFullCaption(true)}
              >
                davomi
              </button>
            )}
          </p>
        )}

        {commentsCount > 0 && (
          <button
            type="button"
            onClick={() => setCommentsWindow({ focus: false })}
            className="mt-1.5 block text-sm text-base-content/60 transition-colors hover:text-base-content"
          >
            {commentsCount === 1 ? "1 ta izohni ko'rish" : `Barcha ${commentsCount} ta izohni ko'rish`}
          </button>
        )}

        {/* my new comments: visible at once, without opening the window */}
        {myComments.length > 0 && (
          <ul className="mt-1.5 flex flex-col gap-1">
            {myComments.map((comment) => (
              <li key={comment._id} className="home-comment-new -mx-2 rounded-field px-2 py-1 text-sm break-words">
                <span className="mr-1.5 font-medium">{comment.user.username}</span>
                {comment.text}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3">
          <CommentForm id={`card-comment-${post._id}`} onSend={sendComment} inputRef={cardInput} />
        </div>
      </div>

      {commentsWindow && (
        <CommentsModal
          post={post}
          liked={liked}
          likes={likes}
          images={images}
          onShowLikes={() => setShowLikes(true)}
          onToggleLike={toggleLike}
          onCommentAdded={handleCommentAdded}
          onCommentDeleted={handleCommentDeleted}
          focusInput={commentsWindow.focus}
          onClose={() => setCommentsWindow(null)}
        />
      )}

      {showLikes && (
        <PeopleModal
          title="Yoqtirganlar"
          emptyText="Hali hech kim yoqtirmadi"
          load={loadLikes}
          onClose={() => setShowLikes(false)}
        />
      )}

      {askDelete && (
        <ConfirmDialog
          title="Postni o'chirasizmi?"
          text="Post va unga yozilgan izohlar o'chadi. Buni qaytarib bo'lmaydi."
          onConfirm={deletePost}
          onCancel={() => setAskDelete(false)}
        />
      )}
    </article>
  )
}

export default PostCard
