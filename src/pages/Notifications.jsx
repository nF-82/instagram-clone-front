import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

const labels = { like: 'postingizni yoqtirdi', follow: 'sizni kuzatdi', message: 'sizga xabar yubordi' }
function Notifications() {
  const { token } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [items, setItems] = useState([])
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
  return <section><h1 className="mb-6 text-2xl font-semibold">Bildirishnomalar</h1>{error && <div role="alert" className="alert alert-error mb-4"><span>{error}</span><button className="btn btn-sm" onClick={refresh}>Qayta urinish</button></div>}{loading ? <div className="skeleton h-16 w-full" /> : items.length === 0 ? <p className="text-base-content/60">Hozircha bildirishnomalar yo'q.</p> : <ul className="space-y-2">{items.map(item => <li key={item._id} className={`flex items-center gap-3 rounded-box p-4 ${item.read ? 'bg-base-100' : 'bg-primary/10'}`}>{item.from && <Avatar user={item.from} size="sm" />}<p><span className="font-semibold">@{item.from?.username || "o'chirilgan foydalanuvchi"}</span> {labels[item.type]}</p></li>)}</ul>}</section>
}
export default Notifications
