import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

import { labels, destination, dayLabel } from '../notificationLinks'
import PostCard from '../components/PostCard'
import { useApi } from '../hooks/useApi'

function groupItems(items) {
  const weekStart = new Date()
  weekStart.setHours(0, 0, 0, 0)
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7)
  const days = new Map()
  for (const item of items) {
    const label = dayLabel(item.createdAt)
    const day = label === 'Bugun' || label === 'Kecha' ? label :
      new Date(item.createdAt) >= weekStart ? 'Shu hafta' : 'Avvalroq'
    if (!days.has(day)) days.set(day, new Map())
    const groups = days.get(day)
    const key = item.type === 'like' && item.targetId ? 'like:' + item.targetId : item._id
    if (!groups.has(key)) groups.set(key, { ...item, actors: new Set() })
    const group = groups.get(key)
    group.actors.add(item.from?._id || item._id)
    if (!item.read) group.read = false
  }
  return [...days]
}

function NoticePost({ id, close }) {
  const api = useApi()
  const [post, setPost] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api('/notifications/' + encodeURIComponent(id) + '/post', { signal: controller.signal })
      .then(data => setPost(data.post))
      .catch(e => { if (!controller.signal.aborted) setError(e.message) })
    return () => controller.abort()
  }, [api, id])
  return <section className="mx-auto max-w-xl">
    <button className="btn btn-ghost mb-3" onClick={close}>← Bildirishnomalar</button>
    {error ? <p role="alert">{error}</p> : post ? <PostCard post={post} onDeleted={close} /> : <div className="skeleton h-64" />}
  </section>
}

const filterTabs = [
  { key: 'all', label: 'Barchasi' },
  { key: 'follow', label: 'Obuna' },
  { key: 'like', label: 'Like' },
  { key: 'comment', label: 'Izoh' },
  { key: 'message', label: 'Xabar' },
]
const notificationDate = new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'medium', timeStyle: 'short' })

function Notifications() {
  const { token } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const pending = useRef(false)
  const initiallyUnread = useRef(new Set())
  const refresh = useCallback(async function loadNotifications() {
    if (busy.current) { pending.current = true; return }
    busy.current = true
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const response = await fetch(`${API_URL}/notifications`, { headers })
      if (response.status === 401) { dispatch(logout()); return }
      const data = await response.json()
      if (!response.ok) throw new Error(data.message)
      for (const item of data.notifications) if (!item.read) initiallyUnread.current.add(item._id)
      setItems(data.notifications.map(item => ({ ...item, read: item.read && !initiallyUnread.current.has(item._id) })))
      const marked = await fetch(`${API_URL}/notifications/read`, { method: 'PATCH', headers })
      if (marked.status === 401) { dispatch(logout()); return }
      if (!marked.ok) throw new Error("Bildirishnomalarni o'qilgan deb belgilab bo'lmadi")
      setError('')
    } catch (e) { setError(e.message || "Server bilan bog'lanib bo'lmadi") }
    finally {
      busy.current = false
      setLoading(false)
      if (pending.current) { pending.current = false; loadNotifications() }
    }
  }, [dispatch, token])
  useEffect(() => { refresh() }, [refresh])
  const firstConnection = useRef(true)
  const onEvent = useCallback(event => {
    if (event === 'connect' && firstConnection.current) { firstConnection.current = false; return }
    if (event === 'connect' || event === 'notification') refresh()
  }, [refresh])
  useChatSocket(token, onEvent)
  const filteredItems = useMemo(() => filter === 'all' ? items : items.filter(item => item.type === filter), [items, filter])

  const [params, setParams] = useSearchParams()
  const id = params.get('post')
  if (id) return <NoticePost key={id} id={id} close={() => setParams({})} />

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Bildirishnomalar</h1>
        <div role="group" aria-label="Bildirishnomalarni filtrlash" className="tabs tabs-box tabs-sm">
          {filterTabs.map(tab => (
            <button key={tab.key} type="button" aria-pressed={filter === tab.key} className={`tab ${filter === tab.key ? 'tab-active' : ''}`} onClick={() => setFilter(tab.key)}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {error && <div role="alert" className="alert alert-error mb-4"><span>{error}</span><button className="btn btn-sm" onClick={refresh}>Qayta urinish</button></div>}
      {loading ? <div className="skeleton h-16 w-full" /> : filteredItems.length === 0 ? <p className="text-base-content/60">{filter === 'all' ? "Hozircha bildirishnomalar yo'q." : "Bu turdagi bildirishnomalar yo'q."}</p> : (
        <ul className="space-y-2" aria-live="polite">
          {groupItems(filteredItems).map(([day, groups]) => (
            <li key={day}>
              <h2 className="py-3 text-sm font-semibold text-base-content/60">{day}</h2>
              <ul className="space-y-2">{[...groups.values()].map(item => (
                  <li key={item._id}>
                    <Link to={destination(item)} className={`flex w-full items-center gap-3 rounded-box p-4 text-left transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${item.read ? 'bg-base-100' : 'bg-primary/10'}`}>
                      {item.from && <Avatar user={item.from} size="sm" />}
                      <span className="min-w-0 flex-1"><span className="block"><span className="font-semibold">@{item.from?.username || "o'chirilgan foydalanuvchi"}</span>{item.actors.size > 1 && ` va yana ${item.actors.size - 1} kishi`} {labels[item.type] || 'yangi bildirishnoma'}</span>{item.createdAt && <time dateTime={item.createdAt} className="mt-1 block text-xs text-base-content/60">{notificationDate.format(new Date(item.createdAt))}</time>}</span>
                    </Link>
                  </li>
              ))}</ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
export default Notifications
