import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PiArrowBendUpLeft, PiArrowLeft, PiBellSlash, PiCheck, PiCheckCircle, PiChecks, PiDotsThreeVertical, PiDownloadSimple, PiImage, PiImages, PiMagnifyingGlass, PiPaperPlaneTilt, PiPencil, PiPlus, PiProhibit, PiPushPin, PiShareFat, PiSmiley, PiTrash, PiX } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

const quickReactions = ['❤️', '👍', '😂', '😮', '😢', '🔥']
const chatStorageKey = (name, userId) => `chat_${name}_${userId}`

function formatLastSeen(value) {
  if (!value) return 'Offline'
  return `Oxirgi marta ${new Intl.DateTimeFormat('uz-UZ', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))}`
}

function formatPreview(lastMessage, username) {
  if (!lastMessage) return `@${username}`
  if (lastMessage.deleted) return 'Xabar o‘chirildi'
  if (lastMessage.kind === 'image') return 'Rasm'
  if (lastMessage.kind === 'video') return 'Video'
  if (lastMessage.kind === 'audio') return 'Ovozli xabar'
  if (lastMessage.kind === 'gif') return 'GIF'
  return lastMessage.text || `@${username}`
}

function formatReplyPreview(reply) {
  if (!reply) return ''
  if (reply.deleted) return 'Xabar o‘chirildi'
  if (reply.kind === 'image') return '📷 Rasm'
  if (reply.kind === 'video') return '🎥 Video'
  if (reply.kind === 'audio') return '🎤 Ovozli xabar'
  if (reply.kind === 'gif') return 'GIF'
  return reply.text || ''
}

function DaisyMessageItem({ message, isMine, currentUserId, onEdit, onDelete, onPreview, onReply, onReact, onForward }) {
  const [reactOpen, setReactOpen] = useState(false)
  const content = message.deleted
    ? 'Xabar o‘chirildi'
    : (message.kind === 'gif' || message.kind === 'image') && message.mediaUrl
      ? <button type="button" aria-label={message.kind === 'gif' ? 'GIFni kattalashtirish' : 'Rasmni kattalashtirish'} onClick={() => onPreview({ kind: 'image', url: message.mediaUrl })} className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><img src={message.mediaUrl} alt={message.kind === 'gif' ? 'Yuborilgan GIF' : 'Yuborilgan rasm'} width="280" height="280" className="max-h-72 max-w-full rounded-lg object-contain transition-opacity hover:opacity-90" loading="lazy" /></button>
      : message.kind === 'video' && message.mediaUrl
        ? <video src={message.mediaUrl} controls preload="metadata" className="max-h-72 max-w-full rounded-lg" />
        : message.kind === 'audio' && message.mediaUrl
          ? <audio src={message.mediaUrl} controls preload="metadata" className="h-10 max-w-[240px] sm:max-w-[280px]" />
          : <>{message.text}{message.edited && <span className="ml-2 text-xs opacity-60">(tahrirlangan)</span>}</>

  const groupedReactions = (message.reactions || []).reduce((acc, item) => {
    const existing = acc.find(entry => entry.emoji === item.emoji)
    const byMe = String(item.user) === String(currentUserId)
    if (existing) {
      existing.count += 1
      if (byMe) existing.byMe = true
    } else {
      acc.push({ emoji: item.emoji, count: 1, byMe })
    }
    return acc
  }, [])

  return (
    <div data-message-id={message._id} className={`group chat ${isMine ? 'chat-end' : 'chat-start'}`}>
      <div className="chat-header px-1 text-xs leading-none text-base-content/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"><time dateTime={message.createdAt}>{message.createdAt ? new Intl.DateTimeFormat('uz-UZ', { hour: '2-digit', minute: '2-digit' }).format(new Date(message.createdAt)) : ''}</time></div>
      <div className={`chat-bubble relative max-w-[90%] px-4 py-2 whitespace-pre-wrap break-words text-base sm:max-w-[75%] ${message.deleted ? 'italic opacity-70' : isMine ? 'chat-bubble-primary' : 'chat-bubble-neutral'}`}>
        {message.replyTo && !message.deleted && (
          <div className={`mb-1.5 rounded-lg border-l-2 px-2.5 py-1 text-xs ${isMine ? 'border-primary-content/60 bg-primary-content/15 text-primary-content/90' : 'border-primary bg-base-100/20 text-base-content/80'}`}>
            {formatReplyPreview(message.replyTo)}
          </div>
        )}
        {content}
        {groupedReactions.length > 0 && !message.deleted && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {groupedReactions.map(item => (
              <button key={item.emoji} type="button" onClick={() => onReact(message._id, item.emoji)} className={`badge badge-sm gap-1 cursor-pointer border ${item.byMe ? 'badge-primary border-primary-content/40' : 'badge-ghost bg-base-100/80 text-base-content'}`}>
                <span>{item.emoji}</span>
                <span>{item.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="chat-footer relative flex items-center gap-1 px-1 text-xs text-base-content/50">
        {isMine && !message.deleted && <span className="flex items-center" title={message.read ? 'O‘qilgan' : 'Yuborilgan'}>{message.read ? <PiChecks className="text-primary" aria-label="O‘qilgan" /> : <PiCheck aria-label="Yuborilgan" />}</span>}
        {!message.deleted && (
          <>
            <button type="button" className="btn btn-ghost btn-xs btn-circle pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Javob berish" title="Javob berish" onClick={() => onReply(message)}><PiArrowBendUpLeft aria-hidden="true" /></button>
            {message.kind !== 'audio' && <button type="button" className="btn btn-ghost btn-xs btn-circle pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Yo‘naltirish" title="Yo‘naltirish" onClick={() => onForward(message)}><PiShareFat aria-hidden="true" /></button>}
            <button type="button" className="btn btn-ghost btn-xs btn-circle pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Reaksiya" title="Reaksiya" onClick={() => setReactOpen(prev => !prev)}><PiSmiley aria-hidden="true" /></button>
            {reactOpen && (
              <div className={`absolute bottom-6 z-20 flex gap-1 rounded-full border border-base-300 bg-base-100 px-2 py-1 shadow-lg ${isMine ? 'right-0' : 'left-0'}`}>
                {quickReactions.map(emoji => (
                  <button key={emoji} type="button" className="btn btn-ghost btn-xs btn-circle text-base" onClick={() => { setReactOpen(false); onReact(message._id, emoji) }}>{emoji}</button>
                ))}
              </div>
            )}
          </>
        )}
        {isMine && !message.deleted && <>{message.kind === 'text' && <button type="button" className="btn btn-ghost btn-xs btn-circle pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Xabarni tahrirlash" title="Tahrirlash" onClick={() => onEdit(message)}><PiPencil aria-hidden="true" /></button>}<button type="button" className="btn btn-ghost btn-xs btn-circle pointer-events-none text-error opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 max-md:pointer-events-auto max-md:opacity-100" aria-label="Xabarni o‘chirish" title="O‘chirish" onClick={() => onDelete(message._id)}><PiTrash aria-hidden="true" /></button></>}
      </div>
    </div>
  )
}

function ConversationRow({ person, active, blocked, pinned, muted, online, lastMessage, onSelect, onMenu }) {
  return (
    <li onContextMenu={event => { event.preventDefault(); event.stopPropagation(); onMenu(event, person) }}>
      <div className={`flex min-h-16 min-w-0 items-center gap-2 rounded-box p-2 hover:bg-base-200 ${active ? 'bg-base-200' : ''} ${blocked ? 'bg-error/10' : ''}`}>
        <Link to={`/profile/${person.username}`} state={{ user: person }} aria-label={`${person.fullName} profilini ochish`} className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Avatar user={person} size="sm" />
          <span className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-base-100 ${online ? 'bg-success' : 'bg-base-300'}`} aria-hidden="true" />
        </Link>
        <button type="button" onClick={() => onSelect(person)} className="min-w-0 flex-1 rounded-box text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="flex items-center gap-1 truncate font-medium">{person.fullName}{blocked && <span className="badge badge-error badge-xs gap-0.5"><PiProhibit aria-hidden="true" />Bloklangan</span>}{pinned && <PiPushPin className="shrink-0 text-xs text-primary" aria-label="Qadalgan" />}{muted && <PiBellSlash className="shrink-0 text-xs text-base-content/50" aria-label="Ovozsiz" />}</span>
          <span className="block truncate text-sm text-base-content/60">{formatPreview(lastMessage, person.username)}</span>
        </button>
        <button type="button" aria-label={`${person.fullName} suhbat amallari`} title="Suhbat amallari" onClick={event => { event.stopPropagation(); onMenu(event, person) }} className="btn btn-ghost btn-sm btn-circle shrink-0 focus-visible:ring-2 focus-visible:ring-primary"><PiDotsThreeVertical aria-hidden="true" /></button>
      </div>
    </li>
  )
}

function Chat() {
  const { user, token } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const linkedUserId = searchParams.get('user')
  const [_users, setUsers] = useState([])
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const [deleteConversationTarget, setDeleteConversationTarget] = useState(null)
  const [newChatOpen, setNewChatOpen] = useState(false)
  const [newChatSearch, setNewChatSearch] = useState('')
  const [newChatPeople, setNewChatPeople] = useState([])
  const [newChatLoading, setNewChatLoading] = useState(false)
  const [newChatError, setNewChatError] = useState('')
  const [previewMedia, setPreviewMedia] = useState(null)
  const [replyTo, setReplyTo] = useState(null)
  const [contextMenu, setContextMenu] = useState(null)
  const [blockedIds, setBlockedIds] = useState(() => new Set())
  const [pinnedIds, setPinnedIds] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(chatStorageKey('pinned', user._id)) || '[]')) } catch { return new Set() }
  })
  const [mutedIds, setMutedIds] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(chatStorageKey('muted', user._id)) || '[]')) } catch { return new Set() }
  })
  const [forwardTarget, setForwardTarget] = useState(null)
  const [galleryOpen, setGalleryOpen] = useState(false)

  useEffect(() => {
    if (!contextMenu) return
    const close = () => setContextMenu(null)
    const onKeyDown = event => { if (event.key === 'Escape') close() }
    window.addEventListener('click', close)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [contextMenu])

  useEffect(() => {
    if (!previewMedia) return
    const onKeyDown = event => {
      if (event.key === 'Escape') setPreviewMedia(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [previewMedia])
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState(false)
  const selectedId = useRef(null)
  const historyRequest = useRef(0)
  const typingTimer = useRef(null)
  const messagesListRef = useRef(null)
  const stickToBottom = useRef(true)
  const pendingMessageId = useRef(null)
  const fileInputRef = useRef(null)

  const request = useCallback(async (path, options = {}) => {
    const res = await fetch(`${API_URL}${path}`, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } })
    const data = await res.json()
    if (res.status === 401) { dispatch(logout()); throw new Error('Sessiya tugadi') }
    if (!res.ok) throw new Error(data.message || 'Xatolik yuz berdi')
    return data
  }, [dispatch, token])

  useEffect(() => {
    if (!newChatOpen) return
    const controller = new AbortController()
    setNewChatLoading(true)
    setNewChatError('')
    const timer = setTimeout(async () => {
      try {
        const query = newChatSearch.trim().replace(/^@/, '').trim()
        const data = await request(query ? `/users/search?q=${encodeURIComponent(query)}` : '/users', { signal: controller.signal })
        if (!controller.signal.aborted) {
          setNewChatPeople(data.users.filter(person => String(person._id) !== String(user._id)))
        }
      } catch (error) {
        if (!controller.signal.aborted) setNewChatError(error.message || "Foydalanuvchilarni yuklab bo'lmadi")
      } finally {
        if (!controller.signal.aborted) setNewChatLoading(false)
      }
    }, 300)
    return () => { clearTimeout(timer); controller.abort() }
  }, [newChatOpen, newChatSearch, request, user._id])

  const refreshList = useCallback(async () => {
    try {
      const [people, chats] = await Promise.all([request('/users'), request('/messages')])
      setBlockedIds(new Set(chats.blockedUserIds || []))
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
        setMessages(previous => {
          const current = previous.filter(item =>
            (String(item.from) === String(user._id) && String(item.to) === String(id)) ||
            (String(item.from) === String(id) && String(item.to) === String(user._id))
          )
          const byId = new Map(data.messages.map(item => [item._id, item]))
          for (const item of current) byId.set(item._id, item)
          return [...byId.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || String(a._id).localeCompare(String(b._id)))
        })
        setHistoryLoading(false)
      }
    } catch (e) {
      if (selectedId.current === id && historyRequest.current === sequence) {
        setError(e.message || 'Xabarlarni olib bo\'lmadi')
        setHistoryLoading(false)
      }
    }
  }, [request, user._id])

  useEffect(() => { refreshList() }, [refreshList])
  useEffect(() => {
    if (!linkedUserId) return
    const person = _users.find(item => String(item._id) === linkedUserId)
    if (!person) return
    pendingMessageId.current = searchParams.get('message')
    setSelected(person)
    setSearchParams({}, { replace: true })
  }, [_users, linkedUserId, searchParams, setSearchParams])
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

  const appendMessage = useCallback(message => {
    if (!message?._id) return
    setMessages(previous => previous.some(item => item._id === message._id) ? previous : [...previous, message])
  }, [])

  const updateConversationPreview = useCallback((otherUser, message) => {
    if (!otherUser?._id || !message) return
    setConversations(previous => {
      const rest = previous.filter(item => String(item.user._id) !== String(otherUser._id))
      return [{ user: otherUser, lastMessage: message }, ...rest]
    })
  }, [])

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
    if (event === 'message' && payload) {
      const otherId = String(payload.from) === String(user._id) ? String(payload.to) : String(payload.from)
      if (selected && String(selected._id) === otherId) {
        appendMessage(payload)
        if (String(payload.from) === otherId) {
          request(`/messages/${otherId}/read`, { method: 'PATCH' }).catch(() => {})
        }
      }
      const existing = conversations.find(item => String(item.user._id) === otherId)?.user || (selected && String(selected._id) === otherId ? selected : null)
      if (existing) updateConversationPreview(existing, payload)
      else refreshList()
      return
    }
    refreshList()
    if (selected) refreshHistory(selected._id)
  }, [appendMessage, conversations, refreshList, refreshHistory, selected, updateConversationPreview, user._id])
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
    pendingMessageId.current = null
    stickToBottom.current = true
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
      const data = await request(`/messages/${selected._id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, replyTo: replyTo?._id || null }) })
      setText('')
      setReplyTo(null)
      appendMessage(data.message)
      updateConversationPreview(selected, data.message)
    } catch (e) { setError(e.message || 'Xabar yuborilmadi') }
    finally { setSending(false) }
  }

  async function sendMedia(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || sending || !selected) return
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    if (!isImage && !isVideo) {
      setError('Faqat rasm yoki video yuklash mumkin')
      return
    }
    const maxBytes = isImage ? 5 * 1024 * 1024 : 10 * 1024 * 1024
    if (file.size > maxBytes) {
      setError(isImage ? 'Rasm hajmi 5MB dan oshmasligi kerak' : 'Video hajmi 10MB dan oshmasligi kerak')
      return
    }
    setSending(true)
    try {
      const mediaUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'))
        reader.readAsDataURL(file)
      })
      const data = await request(`/messages/${selected._id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: isImage ? 'image' : 'video', mediaUrl }),
      })
      appendMessage(data.message)
      updateConversationPreview(selected, data.message)
    } catch (e) { setError(e.message || 'Media yuborilmadi') }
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

  async function reactToMessage(messageId, emoji) {
    const previousMessages = messages
    setMessages(prev => prev.map(item => {
      if (item._id !== messageId) return item
      const currentReactions = item.reactions || []
      const exists = currentReactions.some(r => String(r.user) === String(user._id) && r.emoji === emoji)
      const nextReactions = exists
        ? currentReactions.filter(r => !(String(r.user) === String(user._id) && r.emoji === emoji))
        : [...currentReactions, { user: user._id, emoji }]
      return { ...item, reactions: nextReactions }
    }))
    try {
      const data = await request(`/messages/message/${messageId}/react`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ emoji }) })
      setMessages(previous => previous.map(item => item._id === messageId ? data.message : item))
    } catch (e) {
      setMessages(previousMessages)
      setError(e.message || 'Reaksiya qo‘shilmadi')
    }
  }

  useEffect(() => {
    if (!selected?._id) return
    try {
      const drafts = JSON.parse(localStorage.getItem(chatStorageKey('drafts', user._id)) || '{}')
      setText(drafts[selected._id] || '')
    } catch { setText('') }
  }, [selected?._id, user._id])

  useEffect(() => {
    if (!selected?._id) return
    try {
      const drafts = JSON.parse(localStorage.getItem(chatStorageKey('drafts', user._id)) || '{}')
      if (text) drafts[selected._id] = text
      else delete drafts[selected._id]
      localStorage.setItem(chatStorageKey('drafts', user._id), JSON.stringify(drafts))
    } catch { /* ignore storage errors */ }
  }, [selected?._id, text, user._id])

  function togglePin(person) {
    setContextMenu(null)
    setPinnedIds(prev => {
      const next = new Set(prev)
      if (next.has(String(person._id))) next.delete(String(person._id))
      else next.add(String(person._id))
      localStorage.setItem(chatStorageKey('pinned', user._id), JSON.stringify([...next]))
      return next
    })
  }

  function openConversationMenu(event, person) {
    const bounds = event.currentTarget.getBoundingClientRect()
    setContextMenu({
      x: event.type === 'contextmenu' ? event.clientX : bounds.right,
      y: event.type === 'contextmenu' ? event.clientY : bounds.bottom,
      person,
    })
  }

  function toggleMute(person) {
    setContextMenu(null)
    setMutedIds(prev => {
      const next = new Set(prev)
      if (next.has(String(person._id))) next.delete(String(person._id))
      else next.add(String(person._id))
      localStorage.setItem(chatStorageKey('muted', user._id), JSON.stringify([...next]))
      return next
    })
  }

  async function handleForward(targetUser) {
    if (!forwardTarget) return
    const msg = forwardTarget
    setForwardTarget(null)
    try {
      const body = msg.kind === 'text'
        ? { text: msg.text }
        : { kind: msg.kind, mediaUrl: msg.mediaUrl }
      const data = await request(`/messages/${targetUser._id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      updateConversationPreview(targetUser, data.message)
      if (selected && String(selected._id) === String(targetUser._id)) {
        appendMessage(data.message)
      }
    } catch (e) { setError(e.message || 'Xabar yo‘naltirilmadi') }
  }

  async function handleToggleBlock(person) {
    setContextMenu(null)
    try {
      const data = await request(`/messages/block/${person._id}`, { method: 'POST' })
      setBlockedIds(prev => {
        const next = new Set(prev)
        if (data.blocked) next.add(String(person._id))
        else next.delete(String(person._id))
        return next
      })
    } catch (e) { setError(e.message || 'Amal bajarilmadi') }
  }

  async function handleDeleteConversation(person) {
    setContextMenu(null)
    setDeleteConversationTarget(null)
    try {
      await request(`/messages/conversation/${person._id}`, { method: 'DELETE' })
      setConversations(prev => prev.filter(item => String(item.user._id) !== String(person._id)))
      if (selected && String(selected._id) === String(person._id)) {
        setSelected(null)
        setMessages([])
      }
    } catch (e) { setError(e.message || 'Suhbat o‘chirilmadi') }
  }

  async function confirmDelete() {
    if (!deleteTargetId) return
    const id = deleteTargetId
    setDeleteTargetId(null)
    try {
      const data = await request(`/messages/message/${id}`, { method: 'DELETE' })
      setMessages(previous => previous.map(item => item._id === id ? data.message : item))
    } catch (e) { setError(e.message || 'Xabar o\'chirilmadi') }
  }

  const ordered = useMemo(() => {
    const convUsers = conversations.map(item => item.user)
    const list = selected && !convUsers.some(item => String(item._id) === String(selected._id))
      ? [selected, ...convUsers]
      : convUsers
    return [...list].sort((a, b) => {
      const aPinned = pinnedIds.has(String(a._id)) ? 1 : 0
      const bPinned = pinnedIds.has(String(b._id)) ? 1 : 0
      return bPinned - aPinned
    })
  }, [conversations, selected, pinnedIds])
  const chatMedia = useMemo(() => messages.filter(m => !m.deleted && (m.kind === 'image' || m.kind === 'video' || m.kind === 'gif') && m.mediaUrl), [messages])
  const isOnline = person => onlineUsers.has(String(person._id))
  const visibleMessages = useMemo(() => search.trim() ? messages.filter(message => message.text?.toLowerCase().includes(search.trim().toLowerCase())) : messages, [messages, search])
  const availablePeople = newChatPeople

  useEffect(() => {
    const container = messagesListRef.current
    if (!container) return
    if (stickToBottom.current) container.scrollTop = container.scrollHeight
  }, [visibleMessages.length, typing, selected?._id])
  useEffect(() => {
    if (!pendingMessageId.current || historyLoading) return
    const target = [...(messagesListRef.current?.querySelectorAll('[data-message-id]') || [])]
      .find(element => element.dataset.messageId === pendingMessageId.current)
    if (target) {
      target.scrollIntoView({ block: 'center' })
      stickToBottom.current = false
      pendingMessageId.current = null
    }
  }, [historyLoading, visibleMessages])

  return (
    <section className="w-full">
      <div className="mb-4 flex items-center justify-between"><h1 className="text-balance text-2xl font-semibold">Chat</h1><span className={`badge gap-1.5 ${connected ? 'badge-success badge-outline' : 'badge-ghost'}`}><span className={`size-2 rounded-full ${connected ? 'bg-success' : 'bg-base-content/40'}`} aria-hidden="true" />{connected ? 'Ulangan' : 'Ulanmoqda…'}</span></div>
      {error && <div role="alert" className="alert alert-error mb-4"><span>{error}</span><button className="btn btn-sm" onClick={refreshList}>Qayta urinish</button></div>}
      <div className="grid h-[calc(100dvh-8.5rem)] min-h-[32rem] max-h-[56rem] min-w-0 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm sm:min-h-[36rem] md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <aside className={`${selected ? 'hidden md:block' : 'block'} min-w-0 overflow-y-auto border-b border-base-300 p-3 md:border-b-0 md:border-r md:p-4`}>
          <div className="mb-3 flex items-center justify-between px-2"><h2 className="font-semibold">Suhbatlar</h2><button type="button" className="btn btn-ghost btn-sm btn-circle" aria-label="Yangi suhbat" title="Yangi suhbat" onClick={() => setNewChatOpen(true)}><PiPlus aria-hidden="true" /></button></div>
          {loading ? <div className="skeleton h-16 w-full" /> : ordered.length === 0 ? <p className="text-base-content/60">Hali suhbatlar yo'q. + tugmasi orqali yangi suhbat boshlang.</p> : (
            <ul className="space-y-1">
              {ordered.map(person => (
                <ConversationRow
                  key={person._id}
                  person={person}
                  active={selected?._id === person._id}
                  blocked={blockedIds.has(String(person._id))}
                  pinned={pinnedIds.has(String(person._id))}
                  muted={mutedIds.has(String(person._id))}
                  online={isOnline(person)}
                  lastMessage={conversations.find(item => String(item.user._id) === String(person._id))?.lastMessage}
                  onSelect={selectPerson}
                  onMenu={openConversationMenu}
                />
              ))}
            </ul>
          )}
        </aside>
        <div className={`${selected ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-col`}>
          {!selected ? <p className="m-auto p-6 text-center text-base-content/60">Yozishish uchun foydalanuvchini tanlang.</p> : <>
            <div className="flex min-w-0 items-center gap-3 border-b border-base-300 p-3 sm:p-4"><button type="button" className="btn btn-ghost btn-sm btn-square md:hidden" aria-label="Suhbatlar ro'yxatiga qaytish" onClick={() => { stopTyping(); setSelected(null) }}><PiArrowLeft aria-hidden="true" /></button><Link to={`/profile/${selected.username}`} state={{ user: selected }} aria-label={`${selected.fullName} profilini ochish`} className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Avatar user={selected} size="sm" /><span className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-base-100 ${isOnline(selected) ? 'bg-success' : 'bg-base-300'}`} aria-hidden="true" /></Link><span className="min-w-0"><span className="block truncate font-semibold">{selected.fullName}</span><span className={`block text-xs ${isOnline(selected) ? 'text-success' : 'text-base-content/60'}`}>{typing ? 'Yozmoqda…' : isOnline(selected) ? 'Online' : formatLastSeen(lastSeenByUser[selected._id] || selected.lastSeen)}</span></span><div className="ml-auto flex items-center gap-1"><button type="button" className="btn btn-ghost btn-sm btn-square" aria-label="Media galereyasi" title="Media galereyasi" onClick={() => setGalleryOpen(true)}><PiImages aria-hidden="true" /></button><button type="button" className={`btn btn-ghost btn-sm btn-square ${searchOpen ? 'bg-base-200' : ''}`} aria-label="Chatdan qidirish" onClick={() => setSearchOpen(previous => !previous)}><PiMagnifyingGlass aria-hidden="true" /></button></div></div>
            {searchOpen && <div className="border-b border-base-300 p-3"><input autoFocus aria-label="Chatdan qidirish" className="input input-bordered input-sm w-full" value={search} onChange={event => setSearch(event.target.value)} placeholder="Xabarlardan qidiring…" /></div>}
            <div ref={messagesListRef} onScroll={event => { const box = event.currentTarget; stickToBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80 }} className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8" aria-live="polite">{historyLoading ? <div className="skeleton h-14 w-2/3" /> : visibleMessages.length === 0 && !typing ? <p className="text-base-content/60">{search ? 'Mos xabar topilmadi.' : 'Hali xabarlar yo\'q. Salom deb yozing!'}</p> : visibleMessages.map(message => <DaisyMessageItem key={message._id} message={message} isMine={String(message.from) === String(user._id)} currentUserId={user._id} onEdit={item => { setEditingId(item._id); setEditText(item.text) }} onDelete={id => setDeleteTargetId(id)} onPreview={setPreviewMedia} onReply={setReplyTo} onReact={reactToMessage} onForward={setForwardTarget} />)}{typing && <div className="flex items-center text-sm text-base-content/60" aria-live="polite"><span className="chat-bubble bg-base-200 text-base-content"><span className="loading loading-dots loading-sm" aria-label="Foydalanuvchi yozmoqda" /></span></div>}</div>
            {replyTo && !editingId && (
              <div className="flex items-center justify-between gap-2 border-t border-base-300 bg-base-200/70 px-4 py-2 text-sm">
                <div className="min-w-0 truncate border-l-2 border-primary pl-2">
                  <span className="font-medium text-primary">Javob: </span>
                  <span className="text-base-content/70">{formatReplyPreview(replyTo)}</span>
                </div>
                <button type="button" className="btn btn-ghost btn-xs btn-circle" aria-label="Javobni bekor qilish" onClick={() => setReplyTo(null)}><PiX aria-hidden="true" /></button>
              </div>
            )}
            {editingId ? <form onSubmit={saveEdit} className="flex gap-2 border-t border-base-300 bg-base-200/50 p-3 sm:p-4"><input aria-label="Xabarni tahrirlash" className="input input-bordered min-w-0 flex-1" value={editText} onChange={event => setEditText(event.target.value)} /><button type="button" className="btn btn-ghost btn-square" aria-label="Bekor qilish" title="Bekor qilish" onClick={() => setEditingId(null)}><PiX aria-hidden="true" /></button><button className="btn btn-primary btn-square" aria-label="Saqlash" title="Saqlash"><PiCheck aria-hidden="true" /></button></form> : <form onSubmit={send} className="relative flex items-center gap-2 border-t border-base-300 bg-base-100 p-4 sm:p-5"><input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={sendMedia} /><button type="button" className="btn btn-circle btn-md shrink-0 border border-base-300 bg-base-200 text-xl hover:bg-base-300" aria-label="Rasm yoki video yuklash" title="Rasm (5MB) / Video (10MB)" disabled={sending} onClick={() => fileInputRef.current?.click()}><PiImage aria-hidden="true" /></button><button type="button" className="btn btn-circle btn-md shrink-0 border border-base-300 bg-base-200 text-xl hover:bg-base-300" aria-label="Emoji tanlash" onClick={() => setEmojiOpen(previous => !previous)}><PiSmiley aria-hidden="true" /></button><input aria-label="Xabar matni" name="message" autoComplete="off" className="input min-h-12 min-w-0 flex-1 rounded-2xl border-base-300 bg-base-200 px-5 text-base shadow-inner focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" value={text} maxLength={5000} onChange={changeText} placeholder="Xabar yozing…" /><button type="submit" className="btn btn-circle btn-primary min-h-12 min-w-12 shrink-0 disabled:opacity-50" aria-label="Xabar yuborish" title="Xabar yuborish" disabled={sending || !text.trim()}>{sending ? <span className="loading loading-spinner loading-sm" aria-label="Yuborilmoqda" /> : <PiPaperPlaneTilt aria-hidden="true" className="text-xl" />}</button>{emojiOpen && <div className="absolute bottom-full left-3 mb-2 grid w-64 grid-cols-8 gap-1 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl">{emojis.map(emoji => <button key={emoji} type="button" className="btn btn-ghost btn-sm text-xl" onClick={() => addEmoji(emoji)}>{emoji}</button>)}</div>}</form>}
          </>}
        </div>
      </div>
      {contextMenu && (
        <ul
          className="menu fixed z-50 w-56 rounded-box border border-base-300 bg-base-100 p-1.5 shadow-xl"
          style={{ top: Math.max(8, Math.min(contextMenu.y, window.innerHeight - 190)), left: Math.max(8, Math.min(contextMenu.x, window.innerWidth - 235)) }}
          onClick={event => event.stopPropagation()}
        >
          <li>
            <button type="button" onClick={() => togglePin(contextMenu.person)}>
              <PiPushPin aria-hidden="true" className="text-primary" />
              {pinnedIds.has(String(contextMenu.person._id)) ? 'Qadashni olish' : 'Suhbatni qadash'}
            </button>
          </li>
          <li>
            <button type="button" onClick={() => toggleMute(contextMenu.person)}>
              <PiBellSlash aria-hidden="true" />
              {mutedIds.has(String(contextMenu.person._id)) ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
            </button>
          </li>
          <li>
            <button
              type="button"
              className={blockedIds.has(String(contextMenu.person._id)) ? 'text-success' : 'text-warning'}
              onClick={() => handleToggleBlock(contextMenu.person)}
            >
              {blockedIds.has(String(contextMenu.person._id)) ? (
                <>
                  <PiCheckCircle aria-hidden="true" />
                  Blokdan chiqarish
                </>
              ) : (
                <>
                  <PiProhibit aria-hidden="true" />
                  Bloklash
                </>
              )}
            </button>
          </li>
          <li>
            <button type="button" className="text-error" onClick={() => { setDeleteConversationTarget(contextMenu.person); setContextMenu(null) }}>
              <PiTrash aria-hidden="true" />
              Suhbatni o‘chirish
            </button>
          </li>
        </ul>
      )}
      {deleteConversationTarget && (
        <dialog open className="modal modal-open" aria-labelledby="delete-conversation-title">
          <div className="modal-box max-w-sm">
            <h2 id="delete-conversation-title" className="text-lg font-semibold">Suhbatni o‘chirish</h2>
            <p className="py-3 text-sm text-base-content/70">{deleteConversationTarget.fullName} bilan eski xabarlar faqat sizdan yashiriladi. Yangi xabar kelsa suhbat qayta ko‘rinadi.</p>
            <div className="modal-action"><button type="button" className="btn" onClick={() => setDeleteConversationTarget(null)}>Bekor qilish</button><button type="button" className="btn btn-error" onClick={() => handleDeleteConversation(deleteConversationTarget)}>O‘chirish</button></div>
          </div>
        </dialog>
      )}
      {newChatOpen && (
        <dialog open className="modal modal-open" aria-labelledby="new-chat-title">
          <div className="modal-box max-w-sm">
            <h2 id="new-chat-title" className="text-lg font-semibold">Yangi suhbat</h2>
            <input type="search" name="new-chat-search" aria-label="Foydalanuvchini qidirish" autoComplete="off" className="input input-bordered my-3 w-full" placeholder="Ism yoki username…" value={newChatSearch} onChange={event => setNewChatSearch(event.target.value)} />
            {newChatLoading ? <p className="py-4 text-sm text-base-content/60" role="status">Qidirilmoqda...</p> : newChatError ? <p className="py-4 text-sm text-error" role="alert">{newChatError}</p> : availablePeople.length === 0 ? <p className="py-4 text-sm text-base-content/60">Foydalanuvchi topilmadi.</p> : <ul className="max-h-72 space-y-1 overflow-y-auto overscroll-contain">{availablePeople.map(person => <li key={person._id}><button type="button" className="flex w-full items-center gap-3 rounded-box p-2 text-left hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" onClick={() => { selectPerson(person); setNewChatOpen(false); setNewChatSearch('') }}><Avatar user={person} size="sm" /><span className="min-w-0"><span className="block truncate font-medium">{person.fullName}</span><span className="block truncate text-xs text-base-content/60">@{person.username}</span></span></button></li>)}</ul>}
            <div className="modal-action"><button type="button" className="btn" onClick={() => { setNewChatOpen(false); setNewChatSearch('') }}>Yopish</button></div>
          </div>
        </dialog>
      )}
      {forwardTarget && (
        <dialog className="modal modal-open" aria-modal="true" role="dialog">
          <div className="modal-box max-w-sm">
            <h3 className="mb-3 text-lg font-semibold">Xabarni yo‘naltirish</h3>
            {ordered.length === 0 ? <p className="text-sm text-base-content/60">Suhbatlar yo‘q.</p> : (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {ordered.map(person => (
                  <li key={person._id}>
                    <button type="button" className="flex w-full items-center gap-3 rounded-box p-2 text-left hover:bg-base-200" onClick={() => handleForward(person)}>
                      <Avatar user={person} size="sm" />
                      <span className="truncate font-medium">{person.fullName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="modal-action">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForwardTarget(null)}>Yopish</button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setForwardTarget(null)} />
        </dialog>
      )}
      {galleryOpen && (
        <dialog className="modal modal-open" aria-modal="true" role="dialog">
          <div className="modal-box max-w-2xl">
            <h3 className="mb-3 text-lg font-semibold">Media galereyasi ({chatMedia.length})</h3>
            {chatMedia.length === 0 ? <p className="py-6 text-center text-sm text-base-content/60">Bu suhbatda hali rasm yoki video yo‘q.</p> : (
              <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto">
                {chatMedia.map(item => (
                  <button key={item._id} type="button" className="aspect-square overflow-hidden rounded-lg border border-base-300 bg-base-200" onClick={() => { setGalleryOpen(false); setPreviewMedia({ kind: item.kind === 'video' ? 'video' : 'image', url: item.mediaUrl }) }}>
                    {item.kind === 'video' ? (
                      <video src={item.mediaUrl} className="h-full w-full object-cover" />
                    ) : (
                      <img src={item.mediaUrl} alt="Media" className="h-full w-full object-cover" loading="lazy" />
                    )}
                  </button>
                ))}
              </div>
            )}
            <div className="modal-action">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGalleryOpen(false)}>Yopish</button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setGalleryOpen(false)} />
        </dialog>
      )}
      {deleteTargetId && (
        <dialog className="modal modal-open" aria-modal="true" role="dialog">
          <div className="modal-box max-w-sm">
            <h3 className="text-lg font-semibold">Xabarni o‘chirish</h3>
            <p className="py-3 text-sm text-base-content/70">Haqiqatan ham bu xabarni o‘chirmoqchimisiz?</p>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleteTargetId(null)}>Bekor qilish</button>
              <button type="button" className="btn btn-error btn-sm" onClick={confirmDelete}>O‘chirish</button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setDeleteTargetId(null)} />
        </dialog>
      )}
      {previewMedia && (
        <dialog className="modal modal-open bg-black/85" aria-modal="true" role="dialog" aria-label="Media ko‘rish">
          <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
            <a href={previewMedia.url} download={previewMedia.kind === 'video' ? 'video.mp4' : 'rasm.png'} className="btn btn-circle btn-ghost btn-sm bg-black/50 text-white hover:bg-black/70" aria-label="Yuklab olish" title="Yuklab olish">
              <PiDownloadSimple aria-hidden="true" className="text-xl" />
            </a>
            <button type="button" className="btn btn-circle btn-ghost btn-sm bg-black/50 text-white hover:bg-black/70" aria-label="Yopish" onClick={() => setPreviewMedia(null)}>
              <PiX aria-hidden="true" className="text-xl" />
            </button>
          </div>
          <div className="relative flex max-h-[90vh] max-w-[92vw] items-center justify-center p-2">
            {previewMedia.kind === 'video' ? (
              <video src={previewMedia.url} controls autoPlay className="max-h-[85vh] max-w-[90vw] rounded-lg shadow-2xl" />
            ) : (
              <img src={previewMedia.url} alt="Kattalashtirilgan rasm" className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain shadow-2xl" />
            )}
          </div>
          <div className="modal-backdrop" onClick={() => setPreviewMedia(null)} />
        </dialog>
      )}
    </section>
  )
}

export default Chat
