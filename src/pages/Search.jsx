import { useEffect, useState } from 'react'
import {
  PiArrowClockwise,
  PiClockCounterClockwise,
  PiMagnifyingGlass,
  PiTrash,
  PiUsersThree,
  PiXCircle,
} from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import { logout } from '../redux/userSlice'

// users opened from search are saved here, newest first
const HISTORY_KEY = 'lahza-search-history'
const HISTORY_LIMIT = 6

function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY))
    return Array.isArray(saved) ? saved : []
  } catch (error) {
    console.error(error)
    return []
  }
}

// grey blocks in the shape of the result list, shown while searching
function ResultsSkeleton() {
  return (
    <ul className="flex flex-col gap-2">
      {[1, 2, 3, 4].map((n) => (
        <li key={n} className="flex animate-pulse items-center gap-3 p-2">
          <span className="size-12 shrink-0 rounded-full bg-base-300" />
          <span className="flex flex-col gap-2">
            <span className="h-3 w-28 rounded bg-base-300" />
            <span className="h-3 w-20 rounded bg-base-300" />
          </span>
        </li>
      ))}
    </ul>
  )
}

// one row of the results / recent searches: avatar, full name, username
function UserRow({ user, onClick }) {
  return (
    <li>
      <Link
        to={`/profile/${user.username}`}
        onClick={onClick}
        className="flex items-center gap-3 rounded-field p-2 transition-colors hover:bg-base-200"
      >
        <Avatar user={user} />
        <div className="min-w-0">
          <p className="truncate font-medium">{user.fullName}</p>
          <p className="truncate text-sm text-base-content/60">@{user.username}</p>
        </div>
      </Link>
    </li>
  )
}

function Search() {
  const { token, user } = useSelector((state) => state.user)
  const dispatch = useDispatch()

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // changing this runs the same query again ("Qayta urinish")
  const [attempt, setAttempt] = useState(0)
  const [history, setHistory] = useState(readHistory)

  const trimmed = query.trim()

  // o'z profilim qidiruv natijalarida ham, oxirgi qidiruvlarda ham
  // ko'rinishi shart emas. Backend ham chetlab o'tadi, bu yerda esa
  // himoya qatlami: id yoki username orqali o'zimizni tashlaymiz.
  const isMe = (item) =>
    !!user &&
    (String(item._id) === String(user._id) ||
      (!!item.username && item.username.toLowerCase() === String(user.username || '').toLowerCase()))

  const visibleResults = results.filter((item) => !isMe(item))
  const visibleHistory = history.filter((item) => !isMe(item))

  // wait 400 ms after the last key press: typing "umar" sends one request,
  // not four. The previous request is cancelled when the query changes again.
  useEffect(() => {
    if (!trimmed) {
      setResults([])
      setError('')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/users/search?q=${encodeURIComponent(trimmed)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        const data = await res.json()

        // token is wrong or expired: log out, MainLayout will open /login
        if (res.status === 401) {
          toast.error('Sessiya tugadi, qaytadan kiring')
          return dispatch(logout())
        }
        if (!res.ok) {
          return setError(data.message || 'Xatolik yuz berdi')
        }

        setResults(data.users)
      } catch (err) {
        // the user kept typing and this request was cancelled: not an error
        if (err.name === 'AbortError') return
        console.error(err)
        setError("Server bilan bog'lanib bo'lmadi")
      } finally {
        // an aborted request must not hide the skeleton of the new one
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 400)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed, attempt, token, dispatch])

  // save a user in localStorage, move them to the top if already there
  const remember = (user) => {
    const next = [
      { _id: user._id, username: user.username, fullName: user.fullName, avatar: user.avatar },
      ...history.filter((item) => item._id !== user._id),
    ].slice(0, HISTORY_LIMIT)

    setHistory(next)
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
    } catch (error) {
      console.error(error)
    }
  }

  const clearHistory = () => {
    setHistory([])
    try {
      localStorage.removeItem(HISTORY_KEY)
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <div className="mx-auto max-w-2xl motion-safe:animate-rise">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Qidiruv</h1>
      <p className="mt-1 text-base-content/70">Odamlarni username yoki ism bo'yicha toping.</p>

      <label htmlFor="search" className="sr-only">
        Qidiruv
      </label>
      <div className="input input-lg mt-6 w-full text-base">
        <PiMagnifyingGlass className="text-xl text-base-content/60" aria-hidden="true" />
        <input
          id="search"
          type="text"
          placeholder="Username yoki ism..."
          autoComplete="off"
          className="grow"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="cursor-pointer text-xl text-base-content/60 transition-colors hover:text-base-content"
            onClick={() => setQuery('')}
            aria-label="Qidiruvni tozalash"
          >
            <PiXCircle />
          </button>
        )}
      </div>

      <div className="mt-6">
        {trimmed ? (
          <>
            {loading && <ResultsSkeleton />}

            {!loading && error && (
              <div className="flex flex-col items-start gap-3">
                <p className="text-error">{error}</p>
                <button className="btn btn-sm btn-outline" onClick={() => setAttempt((n) => n + 1)}>
                  <PiArrowClockwise aria-hidden="true" />
                  Qayta urinish
                </button>
              </div>
            )}

            {!loading && !error && visibleResults.length === 0 && (
              <div className="flex flex-col items-start gap-3 rounded-box bg-base-200 p-8 sm:items-center sm:p-12 sm:text-center">
                <PiUsersThree className="text-4xl text-base-content/60" aria-hidden="true" />
                <p className="font-medium">Hech kim topilmadi</p>
                <p className="max-w-sm text-sm text-base-content/70">
                  Boshqa username yoki ism bilan qidirib ko'ring.
                </p>
              </div>
            )}

            {!loading && !error && visibleResults.length > 0 && (
              <>
                <p className="mb-2 text-sm text-base-content/60">{visibleResults.length} ta natija</p>
                <ul className="flex flex-col gap-1">
                  {visibleResults.map((person) => (
                    <UserRow key={person._id} user={person} onClick={() => remember(person)} />
                  ))}
                </ul>
              </>
            )}
          </>
        ) : visibleHistory.length > 0 ? (
          <>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-medium text-base-content/60">
                <PiClockCounterClockwise aria-hidden="true" />
                Oxirgi qidiruvlar
              </h2>
              <button className="btn btn-ghost btn-xs" onClick={clearHistory}>
                <PiTrash aria-hidden="true" />
                Tozalash
              </button>
            </div>
            <ul className="flex flex-col gap-1">
              {visibleHistory.map((person) => (
                <UserRow key={person._id} user={person} onClick={() => remember(person)} />
              ))}
            </ul>
          </>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-box bg-base-200 p-8 sm:items-center sm:p-12 sm:text-center">
            <PiUsersThree className="text-4xl text-base-content/60" aria-hidden="true" />
            <p className="font-medium">Kimni qidiramiz?</p>
            <p className="max-w-sm text-sm text-base-content/70">
              Avval qidirgan odamlaringiz shu yerda saqlanadi.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Search
