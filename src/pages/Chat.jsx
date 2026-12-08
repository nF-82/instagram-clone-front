import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

function Chat() {
  const { user, token } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [users, setUsers] = useState([])
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const selectedId = useRef(null)
  const historyRequest = useRef(0)
  const request = useCallback(async (path, options = {}) => {
    const res = await fetch(`${API_URL}${path}`, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } })
    const data = await res.json()
    if (res.status === 401) { dispatch(logout()); throw new Error('Sessiya tugadi') }
    if (!res.ok) throw new Error(data.message || 'Xatolik yuz berdi')
    return data
  }, [dispatch, token])
  const refreshList = useCallback(async () => {
    try {
      const [people, chats] = await Promise.all([request('/users'), request('/messages')])
      setUsers(people.users.filter(item => item._id !== user._id))
      setConversations(chats.conversations)
      setError('')
    } catch (e) { setError(e.message || "Server bilan bog'lanib bo'lmadi") }
    finally { setLoading(false) }
  }, [request, user._id])
  const refreshHistory = useCallback(async (id) => {
    const sequence = ++historyRequest.current
    try {
      const data = await request(`/messages/${id}`)
      if (selectedId.current === id && historyRequest.current === sequence) {
        setMessages(data.messages)
        setHistoryLoading(false)
      }
    } catch (e) {
      if (selectedId.current === id && historyRequest.current === sequence) {
        setError(e.message || "Xabarlarni olib bo'lmadi")
        setHistoryLoading(false)
      }
    }
  }, [request])
  useEffect(() => { refreshList() }, [refreshList])
  useEffect(() => {
    selectedId.current = selected?._id || null
    historyRequest.current++
    if (!selected) return
    setHistoryLoading(true)
    setMessages([])
    refreshHistory(selected._id)
    return () => { historyRequest.current++ }
  }, [selected, refreshHistory])
  const onEvent = useCallback((event) => {
    if (event === 'notification') return
    refreshList()
    if (selected) refreshHistory(selected._id)
  }, [refreshList, refreshHistory, selected])
  const connected = useChatSocket(token, onEvent)
  async function send(event) {
    event.preventDefault()
    if (!text.trim() || !selected || sending) return
    setSending(true)
    try {
      await request(`/messages/${selected._id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
      setText('')
      await Promise.all([refreshList(), refreshHistory(selected._id)])
    } catch (e) { setError(e.message || 'Xabar yuborilmadi') }
    finally { setSending(false) }
  }
  const ordered = [...conversations.map(item => item.user), ...users.filter(item => !conversations.some(chat => chat.user._id === item._id))]
  return (
    <section>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-semibold">Chat</h1><span className="text-sm text-base-content/60">{connected ? 'Ulangan' : 'Ulanmoqda…'}</span></div>
      {error && <div role="alert" className="alert alert-error mb-4"><span>{error}</span><button className="btn btn-sm" onClick={refreshList}>Qayta urinish</button></div>}
      <div className="grid min-h-[32rem] min-w-0 overflow-hidden rounded-box border border-base-300 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <aside className="border-b border-base-300 p-4 md:border-b-0 md:border-r"><h2 className="mb-3 font-semibold">Suhbatlar</h2>
          {loading ? <div className="skeleton h-16 w-full" /> : ordered.length === 0 ? <p className="text-base-content/60">Boshqa foydalanuvchilar yo'q.</p> :
            <ul className="space-y-1">{ordered.map(person => <li key={person._id}><button onClick={() => setSelected(person)} className={`flex w-full items-center gap-3 rounded-box p-2 text-left hover:bg-base-200 ${selected?._id === person._id ? 'bg-base-200' : ''}`}><Avatar user={person} size="sm" /><span className="min-w-0"><span className="block truncate font-medium">{person.fullName}</span><span className="block truncate text-sm text-base-content/60">{conversations.find(c => c.user._id === person._id)?.lastMessage.text || `@${person.username}`}</span></span></button></li>)}</ul>}
        </aside>
        <div className="flex min-h-[28rem] min-w-0 flex-col">{!selected ? <p className="m-auto p-6 text-base-content/60">Yozishish uchun foydalanuvchini tanlang.</p> : <><div className="flex min-w-0 items-center gap-3 border-b border-base-300 p-4"><Avatar user={selected} size="sm" /><span className="min-w-0 truncate font-semibold">{selected.fullName}</span></div><div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">{historyLoading ? <div className="skeleton h-12 w-2/3" /> : messages.length === 0 ? <p className="text-base-content/60">Hali xabarlar yo'q. Salom deb yozing!</p> : messages.map(message => <div key={message._id} className={`chat ${String(message.from) === user._id ? 'chat-end' : 'chat-start'}`}><div className="chat-bubble whitespace-pre-wrap break-words">{message.text}</div></div>)}</div><form onSubmit={send} className="flex gap-2 border-t border-base-300 p-4"><input aria-label="Xabar matni" className="input input-bordered w-full" value={text} maxLength={5000} onChange={e => setText(e.target.value)} placeholder="Xabar yozing…" /><button className="btn btn-primary" disabled={sending || !text.trim()}>Yuborish</button></form></>}
        </div>
      </div>
    </section>
  )
}
export default Chat
