import { useCallback, useEffect, useRef, useState } from 'react'
import {
  PiCaretLeftBold,
  PiCaretRightBold,
  PiEye,
  PiHeart,
  PiHeartFill,
  PiImageBroken,
  PiPauseFill,
  PiPlayFill,
  PiTrash,
  PiX,
} from 'react-icons/pi'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { useApi } from '../hooks/useApi'
import { timeAgo } from '../utils/timeAgo'
import Avatar from './Avatar'
import ConfirmDialog from './ConfirmDialog'
import PeopleModal from './PeopleModal'

// how long one story stays on screen
const STORY_DURATION = 5000
// pressing longer than this pauses the story instead of switching it
const HOLD_DELAY = 220

// Full screen story viewer.
// groups: [{ user, stories: [{ _id, imageUrl, likes, createdAt }] }] from GET /stories
// Tap the left third = back, the rest = next. Press and hold = pause.
// Keys: ← →, Space (pause), Esc (close).
// Others' stories: like button (opening one counts as a view).
// My stories: who saw it and who liked it + delete button.
// onLikeChange(storyId, liked) / onDeleted(storyId): tell Home, so the row is up to date
function StoryViewer({ groups, startGroup, startStory = 0, onClose, onSeen, onLikeChange, onDeleted }) {
  const me = useSelector((state) => state.user.user)
  const api = useApi()

  // own copy: a deleted story disappears from here at once
  const [items, setItems] = useState(groups)
  const [groupIndex, setGroupIndex] = useState(startGroup)
  const [storyIndex, setStoryIndex] = useState(startStory)

  // the timer stops for any of these reasons
  const [paused, setPaused] = useState(false) // pause button / Space
  const [holding, setHolding] = useState(false) // finger or mouse is held down
  const [hidden, setHidden] = useState(document.hidden) // another browser tab is open
  const [askDelete, setAskDelete] = useState(false)
  const [showViewers, setShowViewers] = useState(false)

  const [readyId, setReadyId] = useState(null)
  const [brokenId, setBrokenId] = useState(null)
  // likes changed while the viewer is open: { storyId: { liked, count } }
  const [likeState, setLikeState] = useState({})
  const [likeKey, setLikeKey] = useState(0)
  const pressStart = useRef(0)
  const closeButton = useRef(null)
  // stories already sent as "viewed" while this viewer is open
  const viewed = useRef(new Set())

  const group = items[groupIndex]
  const story = group.stories[storyIndex]
  const ready = readyId === story._id
  const isMyStory = group.user._id === me._id
  const stopped = paused || holding || hidden || askDelete || showViewers || !ready
  const like = likeState[story._id] ?? {
    liked: (story.likes || []).includes(me._id),
    count: (story.likes || []).length,
  }

  const next = useCallback(() => {
    if (storyIndex < group.stories.length - 1) {
      setStoryIndex(storyIndex + 1)
    } else if (groupIndex < items.length - 1) {
      setGroupIndex(groupIndex + 1)
      setStoryIndex(0)
    } else {
      onClose()
    }
  }, [storyIndex, groupIndex, group.stories.length, items.length, onClose])

  const prev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1)
    } else if (groupIndex > 0) {
      setGroupIndex(groupIndex - 1)
      setStoryIndex(0)
    }
  }, [storyIndex, groupIndex])

  const toggleLike = async () => {
    const before = like
    const after = { liked: !before.liked, count: before.count + (before.liked ? -1 : 1) }
    setLikeState((old) => ({ ...old, [story._id]: after }))
    if (after.liked) setLikeKey((key) => key + 1)
    try {
      const data = await api(`/stories/${story._id}/like`, { method: 'POST' })
      setLikeState((old) => ({ ...old, [story._id]: { liked: data.liked, count: data.likes } }))
      onLikeChange(story._id, data.liked)
    } catch (error) {
      setLikeState((old) => ({ ...old, [story._id]: before }))
      if (!error.silent) toast.error(error.message)
    }
  }

  const deleteStory = async () => {
    try {
      const data = await api(`/stories/${story._id}`, { method: 'DELETE' })
      toast.success(data.message)
      onDeleted(story._id)
      setAskDelete(false)

      const restInGroup = group.stories.filter((item) => item._id !== story._id)
      if (restInGroup.length > 0) {
        // stay in this group: the next story moves into this place (or the last one)
        setItems(items.map((item, index) => (index === groupIndex ? { ...item, stories: restInGroup } : item)))
        setStoryIndex(Math.min(storyIndex, restInGroup.length - 1))
      } else {
        // that was the last story of the group: the group goes away
        const restGroups = items.filter((_, index) => index !== groupIndex)
        if (restGroups.length === 0) return onClose()
        setItems(restGroups)
        setGroupIndex(Math.min(groupIndex, restGroups.length - 1))
        setStoryIndex(0)
      }
    } catch (error) {
      if (!error.silent) toast.error(error.message)
    }
  }

  // remember that this story was seen (the ring turns grey),
  // and tell the author's list "who saw it" (only for others' stories, once)
  useEffect(() => {
    onSeen(story._id)
    if (!isMyStory && !viewed.current.has(story._id)) {
      viewed.current.add(story._id)
      api(`/stories/${story._id}/view`, { method: 'POST' }).catch(() => {})
    }
  }, [story._id, onSeen, isMyStory, api])

  const loadViewers = async () => {
    const data = await api(`/stories/${story._id}/viewers`)
    return data.viewers
  }

  // keyboard (the confirm window stops its own keys, so they do not come here)
  useEffect(() => {
    const handleKey = (e) => {
      if (askDelete || showViewers) return
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === ' ') {
        e.preventDefault()
        setPaused((value) => !value)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [next, prev, onClose, askDelete, showViewers])

  // the story waits while the user is in another tab
  useEffect(() => {
    const handleVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // the page behind does not scroll while a story is open; focus goes to "close"
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  const handlePointerDown = () => {
    pressStart.current = Date.now()
    setHolding(true)
  }

  const handlePointerUp = (e) => {
    setHolding(false)
    // it was a long press: only a pause, do not switch
    if (Date.now() - pressStart.current > HOLD_DELAY) return
    const { left, width } = e.currentTarget.getBoundingClientRect()
    if (e.clientX - left < width / 3) prev()
    else next()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${group.user.username} storisi`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral/95 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* desktop: arrows next to the story */}
      <button
        type="button"
        onClick={prev}
        disabled={groupIndex === 0 && storyIndex === 0}
        aria-label="Oldingi storis"
        className="btn btn-circle btn-ghost mr-4 hidden text-xl text-neutral-content hover:bg-neutral-content/10 disabled:invisible sm:inline-flex"
      >
        <PiCaretLeftBold aria-hidden="true" />
      </button>

      <div
        key={group.user._id}
        className="home-viewer-enter relative h-[100dvh] w-full overflow-hidden bg-black sm:aspect-[9/16] sm:h-[min(92dvh,860px)] sm:w-auto sm:rounded-box"
      >
        {/* photo + tap areas */}
        <div
          className="absolute inset-0 touch-none select-none"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {!ready && <span className="loading loading-spinner loading-lg absolute inset-0 m-auto text-neutral-content/70" />}

          {brokenId === story._id ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-content/70">
              <PiImageBroken className="text-5xl" aria-hidden="true" />
              <p>Rasm ochilmadi</p>
            </div>
          ) : (
            <img
              key={story._id}
              src={story.imageUrl}
              alt={`${group.user.username} storisi`}
              draggable="false"
              onLoad={() => setReadyId(story._id)}
              onError={() => {
                setBrokenId(story._id)
                setReadyId(story._id)
              }}
              className={`size-full object-cover transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
        </div>

        {/* top: progress bars, author, buttons */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-3 pt-3 pb-10 text-white">
          <div className="flex gap-1">
            {group.stories.map((item, index) => (
              <span key={item._id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35">
                {index < storyIndex && <span className="block size-full bg-white" />}
                {index === storyIndex && (
                  <span
                    key={item._id}
                    className="home-story-progress block size-full bg-white"
                    style={{ '--duration': `${STORY_DURATION}ms` }}
                    data-paused={stopped}
                    onAnimationEnd={next}
                  />
                )}
              </span>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <Avatar user={group.user} size="sm" />
            <p className="min-w-0 truncate font-medium">{group.user.username}</p>
            <time dateTime={story.createdAt} className="shrink-0 text-sm text-white/70">
              {timeAgo(story.createdAt)}
            </time>

            <div className="pointer-events-auto ml-auto flex">
              {isMyStory && (
                <button
                  type="button"
                  onClick={() => setAskDelete(true)}
                  aria-label="Storisni o'chirish"
                  className="btn btn-circle btn-ghost btn-sm text-lg text-white hover:bg-white/15"
                >
                  <PiTrash aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaused(!paused)}
                aria-label={paused ? 'Davom ettirish' : "To'xtatish"}
                className="btn btn-circle btn-ghost btn-sm text-lg text-white hover:bg-white/15"
              >
                {paused ? <PiPlayFill aria-hidden="true" /> : <PiPauseFill aria-hidden="true" />}
              </button>
              <button
                ref={closeButton}
                type="button"
                onClick={onClose}
                aria-label="Yopish"
                className="btn btn-circle btn-ghost btn-sm text-xl text-white hover:bg-white/15"
              >
                <PiX aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* bottom: like (others' stories) or number of likes (my story) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-end bg-gradient-to-t from-black/60 to-transparent px-4 pt-16 pb-5 text-white">
          {isMyStory ? (
            // my story: who saw it (the list also shows who liked)
            <button
              type="button"
              onClick={() => setShowViewers(true)}
              className="pointer-events-auto mr-auto flex items-center gap-3 rounded-full bg-black/35 px-3.5 py-2 text-sm font-medium backdrop-blur-sm transition-colors hover:bg-black/55"
            >
              <span className="flex items-center gap-1.5">
                <PiEye className="text-lg" aria-hidden="true" />
                {story.viewsCount ?? 0} ta ko'rdi
              </span>
              <span className="flex items-center gap-1.5">
                <PiHeartFill className="text-lg text-error" aria-hidden="true" />
                {like.count}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleLike}
              aria-pressed={like.liked}
              aria-label={like.liked ? 'Likeni olib tashlash' : 'Storisni yoqtirish'}
              className="pointer-events-auto relative grid size-12 place-items-center rounded-full text-3xl transition-colors hover:bg-white/15"
            >
              {likeKey > 0 && like.liked && (
                <span key={likeKey} className="home-story-like-ring absolute inset-1 rounded-full border-2 border-primary" aria-hidden="true" />
              )}
              <span key={`icon-${likeKey}`} className={`grid place-items-center ${likeKey > 0 && like.liked ? 'home-like-pop' : ''}`}>
                {like.liked ? <PiHeartFill className="text-error drop-shadow" aria-hidden="true" /> : <PiHeart className="drop-shadow" aria-hidden="true" />}
              </span>
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={next}
        aria-label="Keyingi storis"
        className="btn btn-circle btn-ghost ml-4 hidden text-xl text-neutral-content hover:bg-neutral-content/10 sm:inline-flex"
      >
        <PiCaretRightBold aria-hidden="true" />
      </button>

      {showViewers && (
        <PeopleModal
          title="Ko'rganlar"
          emptyText="Hali hech kim ko'rmadi"
          load={loadViewers}
          onClose={() => setShowViewers(false)}
        />
      )}

      {askDelete && (
        <ConfirmDialog
          title="Storisni o'chirasizmi?"
          text="U hamma uchun yo'qoladi. Buni qaytarib bo'lmaydi."
          onConfirm={deleteStory}
          onCancel={() => setAskDelete(false)}
        />
      )}
    </div>
  )
}

export default StoryViewer
