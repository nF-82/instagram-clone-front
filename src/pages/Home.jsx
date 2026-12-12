import { useCallback, useEffect, useRef, useState } from 'react'
import { PiApertureBold, PiArrowClockwise, PiCameraPlus, PiPlusBold } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import Avatar from '../components/Avatar'
import CreateModal from '../components/CreateModal'
import PostCard from '../components/PostCard'
import StoryViewer from '../components/StoryViewer'
import { API_URL } from '../config'
import { useApi } from '../hooks/useApi'
import { logout } from '../redux/userSlice'
import './home.css'

// posts loaded at once; the next part comes while scrolling down
const PAGE_SIZE = 6

// ---------- seen stories (kept in localStorage, per user) ----------
const seenKey = (userId) => `lahza-seen-stories-${userId}`

function readSeen(userId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(seenKey(userId))) || [])
  } catch {
    return new Set()
  }
}

// ---------- skeletons ----------

// grey blocks in the shape of the user list, shown while users are loading
function UsersSkeleton() {
  return (
    <ul className="flex flex-col gap-4">
      {[1, 2, 3, 4].map((n) => (
        <li key={n} className="flex animate-pulse items-center gap-3">
          <span className="size-12 rounded-full bg-base-300" />
          <span className="flex flex-col gap-2">
            <span className="h-3 w-28 rounded bg-base-300" />
            <span className="h-3 w-20 rounded bg-base-300" />
          </span>
        </li>
      ))}
    </ul>
  )
}

function StoriesSkeleton() {
  return (
    <>
      {[1, 2, 3, 4, 5].map((n) => (
        <li key={n} className="flex w-[4.75rem] shrink-0 animate-pulse flex-col items-center gap-2">
          <span className="size-[4.25rem] rounded-full bg-base-300" />
          <span className="h-2.5 w-12 rounded bg-base-300" />
        </li>
      ))}
    </>
  )
}

function PostSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="flex items-center gap-3 pb-3">
        <span className="size-9 rounded-full bg-base-300" />
        <span className="flex flex-col gap-2">
          <span className="h-3 w-28 rounded bg-base-300" />
          <span className="h-2.5 w-14 rounded bg-base-300" />
        </span>
      </div>
      <div className="aspect-[4/5] rounded-box bg-base-300" />
      <div className="mt-4 h-3 w-24 rounded bg-base-300" />
      <div className="mt-3 h-3 w-3/4 rounded bg-base-300" />
    </div>
  )
}

// ---------- one circle in the story row ----------
// avatar inside the aperture ring; lime = not seen yet, grey = seen
function StoryBubble({ user, label, seen, empty = false, delay = 0, onClick, children }) {
  return (
    <li className="relative flex w-[4.75rem] shrink-0 flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        className="home-story-button flex flex-col items-center gap-1.5 rounded-box outline-offset-4"
        aria-label={label}
      >
        <span
          className="home-story-ring"
          data-seen={seen}
          data-empty={empty}
          style={{ '--delay': `${delay}ms` }}
        >
          {/* Avatar has fixed sizes, so the ring makes it a little larger here */}
          <span className="home-story-photo [&>*]:size-[3.75rem]! [&>*]:text-xl!">
            <Avatar user={user} />
          </span>
        </span>
        <span className={`w-full truncate text-center text-xs ${seen || empty ? 'text-base-content/60' : 'font-medium'}`}>
          {user.username}
        </span>
      </button>
      {children}
    </li>
  )
}

function Home() {
  const { user, token } = useSelector((state) => state.user)
  const dispatch = useDispatch()
  const api = useApi()

  // ---------- people (right side) ----------
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const getUsers = async () => {
    try {
      setLoading(true)
      setError('')

      // GET /users is protected: the token goes in the Authorization header
      const res = await fetch(`${API_URL}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()

      // token is wrong or expired: log out, MainLayout will open /login
      if (res.status === 401) {
        toast.error('Sessiya tugadi, qaytadan kiring', { toastId: 'session-ended' })
        return dispatch(logout())
      }
      if (!res.ok) {
        return setError(data.message)
      }

      // do not show the logged-in user in the list
      setUsers(data.users.filter((item) => item._id !== user._id))
    } catch (error) {
      console.error(error)
      setError("Server bilan bog'lanib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

  // ---------- stories ----------
  const [storyGroups, setStoryGroups] = useState([])
  const [storiesLoading, setStoriesLoading] = useState(true)
  const [storiesError, setStoriesError] = useState('')
  const [seen, setSeen] = useState(() => readSeen(user._id))
  const [viewer, setViewer] = useState(null) // { groups, group, story }

  const getStories = useCallback(
    async (signal) => {
      try {
        setStoriesLoading(true)
        setStoriesError('')
        const data = await api('/stories', { signal })
        setStoryGroups(data.stories)
      } catch (error) {
        if (error.name === 'AbortError' || error.silent) return
        setStoriesError(error.message)
      } finally {
        if (!signal?.aborted) setStoriesLoading(false)
      }
    },
    [api],
  )

  const markSeen = useCallback(
    (storyId) => {
      setSeen((old) => {
        if (old.has(storyId)) return old
        const updated = new Set(old).add(storyId)
        // keep only the newest ids, stories live for one day anyway
        localStorage.setItem(seenKey(user._id), JSON.stringify([...updated].slice(-300)))
        return updated
      })
    },
    [user._id],
  )

  const isGroupSeen = (group) => group.stories.every((story) => seen.has(story._id))

  const myGroup = storyGroups.find((group) => group.user._id === user._id)
  // like on Instagram: not seen stories first, then the seen ones
  const otherGroups = storyGroups
    .filter((group) => group.user._id !== user._id)
    .sort((a, b) => isGroupSeen(a) - isGroupSeen(b))
  // the order the viewer plays them in: me, then the row from left to right
  const playOrder = myGroup ? [myGroup, ...otherGroups] : otherGroups

  // a like in the viewer is saved here too, so it is still there next time
  const handleStoryLike = useCallback(
    (storyId, liked) => {
      setStoryGroups((old) =>
        old.map((group) => ({
          ...group,
          stories: group.stories.map((story) => {
            if (story._id !== storyId) return story
            const others = (story.likes || []).filter((id) => id !== user._id)
            return { ...story, likes: liked ? [...others, user._id] : others }
          }),
        })),
      )
    },
    [user._id],
  )

  // a story deleted in the viewer leaves the row too (and its group, if it was the last one)
  const handleStoryDeleted = useCallback((storyId) => {
    setStoryGroups((old) =>
      old
        .map((group) => ({ ...group, stories: group.stories.filter((story) => story._id !== storyId) }))
        .filter((group) => group.stories.length > 0),
    )
  }, [])

  const openStories = (group) => {
    const firstUnseen = group.stories.findIndex((story) => !seen.has(story._id))
    setViewer({
      // a copy, so a new story arriving does not shift the open viewer
      groups: playOrder,
      group: playOrder.indexOf(group),
      story: firstUnseen === -1 ? 0 : firstUnseen,
    })
  }

  // ---------- feed ----------
  const [posts, setPosts] = useState([])
  const [feedLoading, setFeedLoading] = useState(true)
  const [feedError, setFeedError] = useState('')
  const [moreLoading, setMoreLoading] = useState(false)
  const [moreError, setMoreError] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [newPostIds, setNewPostIds] = useState(() => new Set())
  const loadingMore = useRef(false)
  const sentinel = useRef(null)

  const getFeed = useCallback(
    async (signal) => {
      try {
        setFeedLoading(true)
        setFeedError('')
        const data = await api(`/posts/feed?limit=${PAGE_SIZE}`, { signal })
        setPosts(data.posts)
        setHasMore(data.hasMore)
      } catch (error) {
        if (error.name === 'AbortError' || error.silent) return
        setFeedError(error.message)
      } finally {
        if (!signal?.aborted) setFeedLoading(false)
      }
    },
    [api],
  )

  // next part of the feed: posts older than the last one on screen
  const loadMore = useCallback(async () => {
    if (loadingMore.current || !hasMore || posts.length === 0) return
    loadingMore.current = true
    try {
      setMoreLoading(true)
      setMoreError('')
      const before = encodeURIComponent(posts[posts.length - 1].createdAt)
      const data = await api(`/posts/feed?limit=${PAGE_SIZE}&before=${before}`)
      setPosts((old) => {
        // a post may already be on screen (for example, one I just created)
        const ids = new Set(old.map((post) => post._id))
        return [...old, ...data.posts.filter((post) => !ids.has(post._id))]
      })
      setHasMore(data.hasMore)
    } catch (error) {
      if (!error.silent) setMoreError(error.message)
    } finally {
      loadingMore.current = false
      setMoreLoading(false)
    }
  }, [api, hasMore, posts])

  // infinite scroll: when the empty block under the last post gets near the screen
  // (600px before it is visible), the next part is loaded
  useEffect(() => {
    const element = sentinel.current
    if (!element || !hasMore || moreError) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore()
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [loadMore, hasMore, moreError])

  const removePost = (postId) => {
    setPosts((old) => old.filter((post) => post._id !== postId))
  }

  // ---------- create ----------
  const [createType, setCreateType] = useState(null) // null = closed, 'post' | 'story'

  const handleCreated = (type, item) => {
    if (type === 'post') {
      setPosts((old) => [item, ...old])
      setNewPostIds((old) => new Set(old).add(item._id))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      getStories()
    }
  }

  // ---------- first load ----------
  useEffect(() => {
    const controller = new AbortController()
    getUsers()
    getStories(controller.signal)
    getFeed(controller.signal)
    return () => controller.abort()
  }, [])

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="mx-auto w-full max-w-[30rem]">
        <div className="flex items-center justify-between gap-4">
          <h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight sm:text-3xl">Salom, {user.fullName}</h1>
          <button
            type="button"
            className="btn btn-primary btn-sm shrink-0 transition-transform active:scale-[0.97] sm:btn-md"
            onClick={() => setCreateType('post')}
          >
            <PiPlusBold aria-hidden="true" />
            Yaratish
          </button>
        </div>

        {/* ---------- stories ---------- */}
        <nav aria-label="Storislar" className="-mx-4 mt-6 sm:mx-0">
          <ul className="home-no-scrollbar flex gap-3 overflow-x-auto px-4 pt-1 pb-2 sm:px-0">
            {/* my own circle: my stories, or "+" to add one */}
            <StoryBubble
              user={user}
              label={myGroup ? 'Mening storisim' : "Storis qo'shish"}
              seen={myGroup ? isGroupSeen(myGroup) : false}
              empty={!myGroup}
              onClick={() => (myGroup ? openStories(myGroup) : setCreateType('story'))}
            >
              <button
                type="button"
                onClick={() => setCreateType('story')}
                aria-label="Yangi storis qo'shish"
                className="absolute top-[3rem] right-1.5 grid size-6 place-items-center rounded-full border-2 border-base-100 bg-primary text-xs text-primary-content transition-transform hover:scale-110"
              >
                <PiPlusBold aria-hidden="true" />
              </button>
            </StoryBubble>

            {storiesLoading && <StoriesSkeleton />}

            {!storiesLoading &&
              !storiesError &&
              otherGroups.map((group, index) => (
                <StoryBubble
                  key={group.user._id}
                  user={group.user}
                  label={`${group.user.username} storisi`}
                  seen={isGroupSeen(group)}
                  delay={(index + 1) * 70}
                  onClick={() => openStories(group)}
                />
              ))}

            {!storiesLoading && storiesError && (
              <li className="flex items-center gap-3 self-center pb-5 text-sm">
                <span className="text-error">{storiesError}</span>
                <button type="button" className="btn btn-xs btn-outline" onClick={() => getStories()}>
                  <PiArrowClockwise aria-hidden="true" />
                  Qayta urinish
                </button>
              </li>
            )}
          </ul>
        </nav>

        {/* ---------- feed ---------- */}
        <div className="mt-6 border-t border-base-300 pt-8">
          {feedLoading && (
            <div className="flex flex-col gap-12">
              <PostSkeleton />
              <PostSkeleton />
            </div>
          )}

          {!feedLoading && feedError && (
            <div className="flex flex-col items-start gap-3 rounded-box bg-base-200 p-8">
              <p className="font-medium">Lenta yuklanmadi</p>
              <p className="text-error">{feedError}</p>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => getFeed()}>
                <PiArrowClockwise aria-hidden="true" />
                Qayta urinish
              </button>
            </div>
          )}

          {!feedLoading && !feedError && posts.length === 0 && (
            <div className="flex flex-col items-start gap-4 rounded-box border border-dashed border-base-300 p-8 sm:p-12">
              <span className="grid size-14 place-items-center rounded-box bg-primary text-3xl text-primary-content">
                <PiCameraPlus aria-hidden="true" />
              </span>
              <h2 className="text-xl font-semibold">Lentangiz hozircha bo'sh</h2>
              <p className="max-w-md text-base-content/70">
                Birinchi rasmni siz joylang: u shu yerda, hammaning lentasida chiqadi.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => setCreateType('post')}>
                <PiPlusBold aria-hidden="true" />
                Post joylash
              </button>
            </div>
          )}

          {!feedLoading && !feedError && posts.length > 0 && (
            <div className="flex flex-col gap-12">
              {posts.map((post) => (
                <PostCard key={post._id} post={post} isNew={newPostIds.has(post._id)} onDeleted={removePost} />
              ))}

              {/* infinite scroll trigger */}
              <div ref={sentinel} aria-hidden="true" />

              {moreLoading && <PostSkeleton />}

              {moreError && (
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-error">{moreError}</span>
                  <button type="button" className="btn btn-xs btn-outline" onClick={loadMore}>
                    <PiArrowClockwise aria-hidden="true" />
                    Qayta urinish
                  </button>
                </div>
              )}

              {!hasMore && (
                <p className="flex items-center justify-center gap-2 pb-4 text-sm text-base-content/60">
                  <PiApertureBold className="text-lg" aria-hidden="true" />
                  Hamma postlarni ko'rdingiz
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* People: data from GET /users */}
      <aside className="self-start motion-safe:animate-rise lg:sticky lg:top-10" style={{ animationDelay: '120ms' }}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Odamlar</h2>
          {!loading && <span className="text-sm text-base-content/60">{users.length} ta</span>}
        </div>

        <div className="mt-4">
          {loading && <UsersSkeleton />}

          {!loading && error && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-error">{error}</p>
              <button className="btn btn-sm btn-outline" onClick={getUsers}>
                <PiArrowClockwise aria-hidden="true" />
                Qayta urinish
              </button>
            </div>
          )}

          {!loading && !error && users.length === 0 && (
            <p className="text-base-content/70">Hozircha boshqa foydalanuvchi yo'q. Do'stlaringizni taklif qiling.</p>
          )}

          {!loading && !error && users.length > 0 && (
            <ul className="flex flex-col gap-4">
              {users.map((item) => (
                <li key={item._id} className="flex items-center gap-3">
                  <Avatar user={item} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.fullName}</p>
                    <p className="truncate text-sm text-base-content/60">@{item.username}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <CreateModal
        open={createType !== null}
        type={createType || 'post'}
        onClose={() => setCreateType(null)}
        onCreated={handleCreated}
      />

      {viewer && (
        <StoryViewer
          groups={viewer.groups}
          startGroup={viewer.group}
          startStory={viewer.story}
          onClose={() => setViewer(null)}
          onSeen={markSeen}
          onLikeChange={handleStoryLike}
          onDeleted={handleStoryDeleted}
        />
      )}
    </div>
  )
}

export default Home
