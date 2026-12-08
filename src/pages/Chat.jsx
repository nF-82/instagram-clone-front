import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PiArrowLeft, PiCheck, PiChecks, PiMagnifyingGlass, PiPaperPlaneTilt, PiPencil, PiSmiley, PiTrash, PiX } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

const emojis = ['😀', '😂', '😍', '😎', '😭', '😡', '👍', '❤️', '🔥', '🎉', '🤝', '🙏', '✨', '💯', '🙌', '👋']

function formatLastSeen(value) {
  if (!value) return 'Offline'
  return `Oxirgi marta ${new Intl.DateTimeFormat('uz-UZ', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))}`
}

function MessageItem({ message, isMine, onEdit, onDelete }) {
  const content = message.deleted
    ? 'Xabar o‘chirildi'
    : message.kind === 'gif' && message.mediaUrl
      ? <img src={message.mediaUrl} alt="Yuborilgan GIF" className="max-h-72 max-w-full rounded-lg object-contain" loading="lazy" />
      : <>{message.text}{message.edited && <span className="ml-2 text-xs opacity-60">(tahrirlangan)</span>}</>

  return (
    <div className={`group chat ${isMine ? 'chat-end' : 'chat-start'}`}>
      <div className="group relative max-w-[90%] sm:max-w-[75%]">
        <div className={`chat-bubble relative whitespace-pre-wrap break-words text-base ${message.deleted ? 'italic opacity-70' : isMine ? 'chat-bubble-primary' : 'bg-base-200 text-base-content'} ${isMine ? 'pb-7 pr-12' : ''}`}>
          {content}
          {isMine && !message.deleted && <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100"><button type="button" className="btn btn-ghost btn-xs btn-circle text-primary-content/80 hover:bg-primary-content/15 hover:text-primary-content" aria-label="Xabarni tahrirlash" onClick={() => onEdit(message)}><PiPencil aria-hidden="true" /></button><button type="button" className="btn btn-ghost btn-xs btn-circle text-primary-content/80 hover:bg-primary-content/15 hover:text-primary-content" aria-label="Xabarni o‘chirish" onClick={() => onDelete(message._id)}><PiTrash aria-hidden="true" /></button></div>}
          {isMine && <span className="absolute right-3 bottom-2 flex items-center gap-1 text-xs text-primary-content/75">{message.read ? <PiChecks aria-label="O‘qilgan" /> : <PiCheck aria-label="Yuborilgan" />}</span>}
        </div>
      </div>
    </div>
  )
}

function DaisyMessageItem({ message, isMine, onEdit, onDelete }) {
  const content = message.deleted
    ? 'Xabar o‘chirildi'
    : message.kind === 'gif' && message.mediaUrl
      ? <img src={message.mediaUrl} alt="Yuborilgan GIF" className="max-h-72 max-w-full rounded-lg object-contain" loading="lazy" />
      : <>{message.text}{message.edited && <span className="ml-2 text-xs opacity-60">(tahrirlangan)</span>}</>

  return (
    <div className={`chat ${isMine ? 'chat-end' : 'chat-start'}`}>
      <div className="chat-header px-1 text-xs leading-none text-base-content/50"><time dateTime={message.createdAt}>{message.createdAt ? new Intl.DateTimeFormat('uz-UZ', { hour: '2-digit', minute: '2-digit' }).format(new Date(message.createdAt)) : ''}</time></div>
      <div className={`chat-bubble max-w-[90%] px-4 py-2 whitespace-pre-wrap break-words text-base sm:max-w-[75%] ${message.deleted ? 'italic opacity-70' : isMine ? 'chat-bubble-primary' : 'chat-bubble-neutral'}`}>{content}</div>
      <div className="chat-footer flex items-center gap-2 px-1 text-xs text-base-content/50"><span>{message.deleted ? 'O‘chirildi' : isMine ? (message.read ? 'O‘qilgan' : 'Yuborilgan') : ''}</span>{isMine && <span className="flex items-center">{message.read ? <PiChecks className="text-primary" aria-label="O‘qilgan" /> : <PiCheck aria-label="Yuborilgan" />}</span>}{isMine && !message.deleted && <><button type="button" className="btn btn-ghost btn-xs pointer-events-none gap-1 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Xabarni tahrirlash" onClick={() => onEdit(message)}><PiPencil aria-hidden="true" /> Tahrirlash</button><button type="button" className="btn btn-ghost btn-xs pointer-events-none gap-1 text-error opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Xabarni o‘chirish" onClick={() => onDelete(message._id)}><PiTrash aria-hidden="true" /> O‘chirish</button></>}</div>
    </div>
  )
}

function Chat() {
  const { user, token } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [users, setUsers] = useState([])
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState(false)
  const selectedId = useRef(null)
  const historyRequest = useRef(0)
  const typingTimer = useRef(null)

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

  const refreshHistory = useCallback(async id => {
    const sequence = ++historyRequest.current
    try {
      const data = await request(`/messages/${id}`)
      if (selectedId.current === id && historyRequest.current === sequence) {
        setMessages(data.messages)
        setHistoryLoading(false)
      }
    } catch (e) {
      if (selectedId.current === id && historyRequest.current === sequence) {
        setError(e.message || 'Xabarlarni olib bo\'lmadi')
        setHistoryLoading(false)
      }
    }
  }, [request])

  useEffect(() => { refreshList() }, [refreshList])
  useEffect(() => {
    selectedId.current = selected?._id || null
    historyRequest.current++
    setTyping(false)
    setEditingId(null)
    setSearch('')
    if (!selected) return undefined
    const requestSequence = historyRequest.current
    setHistoryLoading(true)
    setMessages([])
    refreshHistory(selected._id)
    return () => { if (historyRequest.current === requestSequence) historyRequest.current++ }
  }, [selected, refreshHistory])

  const onEvent = useCallback((event, payload) => {
    if (event === 'notification') return
    if (event === 'message:updated') {
      setMessages(previous => previous.map(item => item._id === payload._id ? payload : item))
      refreshList()
      return
    }
    if (event === 'messages:read') {
      setMessages(previous => previous.map(item => String(item.from) === String(user._id) && String(item.to) === String(payload.userId) ? { ...item, read: true } : item))
      return
    }
    refreshList()
    if (selected) refreshHistory(selected._id)
  }, [refreshList, refreshHistory, selected, user._id])
  const onTyping = useCallback(event => {
    if (selectedId.current === event.from) setTyping(event.isTyping)
  }, [])
  const { connected, onlineUsers, lastSeenByUser, sendTyping } = useChatSocket(token, onEvent, onTyping)

  const stopTyping = useCallback(() => {
    if (!selectedId.current) return
    sendTyping(selectedId.current, false)
    setTyping(false)
    if (typingTimer.current) clearTimeout(typingTimer.current)
  }, [sendTyping])

  function selectPerson(person) {
    stopTyping()
    setTyping(false)
    setText('')
    setSelected(person)
  }

  function changeText(event) {
    const value = event.target.value
    setText(value)
    if (!selectedId.current) return
    sendTyping(selectedId.current, Boolean(value.trim()))
    if (typingTimer.current) clearTimeout(typingTimer.current)
    if (value.trim()) typingTimer.current = setTimeout(stopTyping, 1400)
  }

  function addEmoji(emoji) {
    setText(previous => `${previous}${emoji}`)
    setEmojiOpen(false)
  }

  async function send(event) {
    event.preventDefault()
    if (sending || !selected || !text.trim()) return
    stopTyping()
    setSending(true)
    try {
      await request(`/messages/${selected._id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
      setText('')
      await Promise.all([refreshList(), refreshHistory(selected._id)])
    } catch (e) { setError(e.message || 'Xabar yuborilmadi') }
    finally { setSending(false) }
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (!editingId || !editText.trim()) return
    try {
      const data = await request(`/messages/message/${editingId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: editText }) })
      setMessages(previous => previous.map(item => item._id === editingId ? data.message : item))
      setEditingId(null)
      setEditText('')
    } catch (e) { setError(e.message || 'Xabar tahrirlanmadi') }
  }

  async function removeMessage(id) {
    if (!window.confirm('Bu xabar o\'chirilsinmi?')) return
    try {
      const data = await request(`/messages/message/${id}`, { method: 'DELETE' })
      setMessages(previous => previous.map(item => item._id === id ? data.message : item))
    } catch (e) { setError(e.message || 'Xabar o\'chirilmadi') }
  }

  const ordered = [...conversations.map(item => item.user), ...users.filter(item => !conversations.some(chat => chat.user._id === item._id))]
  const isOnline = person => onlineUsers.has(String(person._id))
  const visibleMessages = useMemo(() => search.trim() ? messages.filter(message => message.text?.toLowerCase().includes(search.trim().toLowerCase())) : messages, [messages, search])

  return (
    <section className="w-full">
      <div className="mb-4 flex items-center justify-between"><h1 className="text-balance text-2xl font-semibold">Chat</h1><span className={`badge gap-1.5 ${connected ? 'badge-success badge-outline' : 'badge-ghost'}`}><span className={`size-2 rounded-full ${connected ? 'bg-success' : 'bg-base-content/40'}`} aria-hidden="true" />{connected ? 'Ulangan' : 'Ulanmoqda…'}</span></div>
      {error && <div role="alert" className="alert alert-error mb-4"><span>{error}</span><button className="btn btn-sm" onClick={refreshList}>Qayta urinish</button></div>}
      <div className="grid h-[calc(100dvh-8.5rem)] min-h-[32rem] max-h-[56rem] min-w-0 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm sm:min-h-[36rem] md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <aside className={`${selected ? 'hidden md:block' : 'block'} min-w-0 overflow-y-auto border-b border-base-300 p-3 md:border-b-0 md:border-r md:p-4`}><h2 className="mb-3 px-2 font-semibold">Suhbatlar</h2>{loading ? <div className="skeleton h-16 w-full" /> : ordered.length === 0 ? <p className="text-base-content/60">Boshqa foydalanuvchilar yo'q.</p> : <ul className="space-y-1">{ordered.map(person => <li key={person._id}><button onClick={() => selectPerson(person)} className={`flex min-h-16 w-full items-center gap-3 rounded-box p-2 text-left transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected?._id === person._id ? 'bg-base-200' : ''}`}><Link to={`/profile/${person.username}`} state={{ user: person }} aria-label={`${person.fullName} profilini ochish`} onClick={event => event.stopPropagation()} className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Avatar user={person} size="sm" /><span className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-base-100 ${isOnline(person) ? 'bg-success' : 'bg-base-300'}`} aria-label={isOnline(person) ? 'Online' : 'Offline'} /></Link><span className="min-w-0"><span className="block truncate font-medium">{person.fullName}</span><span className="block truncate text-sm text-base-content/60">{conversations.find(c => c.user._id === person._id)?.lastMessage.text || `@${person.username}`}</span></span></button></li>)}</ul>}</aside>
        <div className={`${selected ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-col`}>
          {!selected ? <p className="m-auto p-6 text-center text-base-content/60">Yozishish uchun foydalanuvchini tanlang.</p> : <>
            <div className="flex min-w-0 items-center gap-3 border-b border-base-300 p-3 sm:p-4"><button type="button" className="btn btn-ghost btn-sm btn-square md:hidden" aria-label="Suhbatlar ro'yxatiga qaytish" onClick={() => { stopTyping(); setSelected(null) }}><PiArrowLeft aria-hidden="true" /></button><Link to={`/profile/${selected.username}`} state={{ user: selected }} aria-label={`${selected.fullName} profilini ochish`} className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Avatar user={selected} size="sm" /><span className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-base-100 ${isOnline(selected) ? 'bg-success' : 'bg-base-300'}`} aria-hidden="true" /></Link><span className="min-w-0"><span className="block truncate font-semibold">{selected.fullName}</span><span className={`block text-xs ${isOnline(selected) ? 'text-success' : 'text-base-content/60'}`}>{typing ? 'Yozmoqda…' : isOnline(selected) ? 'Online' : formatLastSeen(lastSeenByUser[selected._id] || selected.lastSeen)}</span></span><div className="ml-auto flex items-center gap-1"><button type="button" className={`btn btn-ghost btn-sm btn-square ${searchOpen ? 'bg-base-200' : ''}`} aria-label="Chatdan qidirish" onClick={() => setSearchOpen(previous => !previous)}><PiMagnifyingGlass aria-hidden="true" /></button></div></div>
            {searchOpen && <div className="border-b border-base-300 p-3"><input autoFocus aria-label="Chatdan qidirish" className="input input-bordered input-sm w-full" value={search} onChange={event => setSearch(event.target.value)} placeholder="Xabarlardan qidiring…" /></div>}
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8" aria-live="polite">{historyLoading ? <div className="skeleton h-14 w-2/3" /> : visibleMessages.length === 0 && !typing ? <p className="text-base-content/60">{search ? 'Mos xabar topilmadi.' : 'Hali xabarlar yo\'q. Salom deb yozing!'}</p> : visibleMessages.map(message => <DaisyMessageItem key={message._id} message={message} isMine={String(message.from) === String(user._id)} onEdit={item => { setEditingId(item._id); setEditText(item.text) }} onDelete={removeMessage} />)}{typing && <div className="flex items-center text-sm text-base-content/60" aria-live="polite"><span className="chat-bubble bg-base-200 text-base-content"><span className="loading loading-dots loading-sm" aria-label="Foydalanuvchi yozmoqda" /></span></div>}</div>
            {editingId ? <form onSubmit={saveEdit} className="flex gap-2 border-t border-base-300 bg-base-200/50 p-3 sm:p-4"><input aria-label="Xabarni tahrirlash" className="input input-bordered min-w-0 flex-1" value={editText} onChange={event => setEditText(event.target.value)} /><button type="button" className="btn btn-ghost" onClick={() => setEditingId(null)}><PiX aria-hidden="true" /> Bekor qilish</button><button className="btn btn-primary">Saqlash</button></form> : <form onSubmit={send} className="relative flex items-center gap-3 border-t border-base-300 bg-base-100 p-4 sm:p-5"><button type="button" className="btn btn-circle btn-md shrink-0 border border-base-300 bg-base-200 text-xl hover:bg-base-300" aria-label="Emoji tanlash" onClick={() => setEmojiOpen(previous => !previous)}><PiSmiley aria-hidden="true" /></button><input aria-label="Xabar matni" name="message" autoComplete="off" className="input min-h-12 min-w-0 flex-1 rounded-2xl border-base-300 bg-base-200 px-5 text-base shadow-inner focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" value={text} maxLength={5000} onChange={changeText} placeholder="Xabar yozing…" /><button type="submit" className="btn btn-circle btn-primary min-h-12 min-w-12 shrink-0 disabled:opacity-50" aria-label="Xabar yuborish" title="Xabar yuborish" disabled={sending || !text.trim()}>{sending ? <span className="loading loading-spinner loading-sm" aria-label="Yuborilmoqda" /> : <PiPaperPlaneTilt aria-hidden="true" className="text-xl" />}</button>{emojiOpen && <div className="absolute bottom-full left-3 mb-2 grid w-64 grid-cols-8 gap-1 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl">{emojis.map(emoji => <button key={emoji} type="button" className="btn btn-ghost btn-sm text-xl" onClick={() => addEmoji(emoji)}>{emoji}</button>)}</div>}</form>}
          </>}
        </div>
      </div>
    </section>
  )
}

export default Chat
