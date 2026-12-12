import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

const labels = {
  like: 'postingizni yoqtirdi',
  follow: 'sizga obuna bo‘ldi',
  message: 'sizga xabar yubordi',
  comment: 'postingizga izoh qoldirdi',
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

  function notificationDestination(item) {
    if (item.type === 'message') {
      const userId = item.from?._id
      const query = new URLSearchParams()
      if (userId) query.set('user', userId)
      if (item.targetId) query.set('message', item.targetId)
      return { to: query.toString() ? `/chat?${query}` : '/chat' }
    }
    if (item.type === 'like' || item.type === 'comment') {
      return { to: '/profile' }
    }
    if (item.from?.username) {
      return { to: `/profile/${item.from.username}`, state: { user: item.from } }
    }
    return { to: '/notifications' }
  }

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
          {filteredItems.map(item => (
            <li key={item._id}>
              <Link {...notificationDestination(item)} className={`flex w-full items-center gap-3 rounded-box p-4 text-left transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${item.read ? 'bg-base-100' : 'bg-primary/10'}`}>
                {item.from && <Avatar user={item.from} size="sm" />}
                <span className="min-w-0 flex-1"><span className="block"><span className="font-semibold">@{item.from?.username || "o'chirilgan foydalanuvchi"}</span> {labels[item.type] || 'yangi bildirishnoma'}</span>{item.createdAt && <time dateTime={item.createdAt} className="mt-1 block text-xs text-base-content/60">{notificationDate.format(new Date(item.createdAt))}</time>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
export default Notifications
