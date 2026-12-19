import { memo, Fragment, useLayoutEffect, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { dayLabel } from '../notificationLinks'
import './chat.css'
import { PiArrowDown, PiArrowBendUpLeft, PiArrowLeft, PiBellSlash, PiCheck, PiCheckCircle, PiChecks, PiDotsThreeVertical, PiDownloadSimple, PiImage, PiImages, PiMagnifyingGlass, PiPaperPlaneTilt, PiPencil, PiPlus, PiProhibit, PiPushPin, PiShareFat, PiSmiley, PiTrash, PiX } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import useChatSocket from '../hooks/useChatSocket'
import { logout } from '../redux/userSlice'

const quickReactions = ['❤️', '👍', '😂', '😮', '😢', '🔥']
const EMOJI_CATEGORIES = [
  { label: 'Yuzlar', emojis: ['😀', '😂', '🥹', '😍', '😎', '🥳', '🤔', '😴', '😭', '😡', '🤯', '😇', '🤗', '🤭', '🤫', '😬'] },
  { label: 'Qo‘llar', emojis: ['👍', '👎', '👏', '🙌', '🤝', '🙏', '✌️', '🤞', '👌', '💪', '👋', '🫶', '🫡', '✍️', '🤙', '👊'] },
  { label: 'Yuraklar', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💖', '💘', '💝', '💔', '❤️‍🔥', '💕', '💞', '💓'] },
  { label: 'Belgilar', emojis: ['🔥', '✨', '🎉', '💯', '⭐', '⚡', '🚀', '🎯', '🏆', '📌', '✅', '❌', '❗', '❓', '🎵', '📸'] },
]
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

// XMLHttpRequest reports upload progress. Older servers accept data URLs in JSON.
function uploadMedia(url, token, body, multipart, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    const { file, ...payload } = body
    let data
    if (multipart && file) {
      data = new FormData()
      for (const key of ['clientId', 'kind', 'text', 'replyTo']) {
        if (payload[key] != null) data.append(key, payload[key])
      }
      data.append('media', file)
    } else {
      xhr.setRequestHeader('Content-Type', 'application/json')
      data = JSON.stringify(payload)
    }
    xhr.responseType = 'json'
    xhr.timeout = 180000
    xhr.upload.onprogress = event => {
      if (event.lengthComputable && event.total) onProgress(Math.floor(event.loaded * 100 / event.total))
    }
    xhr.upload.onload = () => onProgress(100)
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response?.message?._id) resolve(xhr.response)
      else reject(Object.assign(new Error(xhr.response?.message || 'Media yuborilmadi'), { status: xhr.status }))
    }
    xhr.onerror = () => reject(new Error('Ulanish uzildi'))
    xhr.ontimeout = () => reject(new Error('Yuklash vaqti tugadi'))
    xhr.send(data)
  })
}

function ChatMedia({ message, onPreview }) {
  const { kind, mediaUrl, pending, progress = 0 } = message
  const waiting = progress >= 100
  function followBottom(event) {
    const list = event.currentTarget.closest('[data-chat-list]')
    if (list?.dataset.follow === 'true') list.scrollTop = list.scrollHeight
  }
  return (
    <div className="chat-attachment">
      {kind === 'video' ? (
        <video src={mediaUrl} controls={!pending} playsInline preload="metadata" onLoadedMetadata={followBottom} />
      ) : (
        <button type="button" disabled={pending} aria-label={kind === 'gif' ? 'GIFni kattalashtirish' : 'Rasmni kattalashtirish'}
          onClick={() => onPreview({ kind: 'image', url: mediaUrl })}>
          <img src={mediaUrl} alt={kind === 'gif' ? 'Yuborilgan GIF' : 'Yuborilgan rasm'} onLoad={followBottom} loading={pending ? 'eager' : 'lazy'} />
        </button>
      )}
      {pending && (
        <div className="chat-upload" role="progressbar" aria-label={waiting ? 'Tasdiq kutilmoqda' : 'Yuborilmoqda'}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={waiting ? undefined : progress}>
          <div className="relative grid size-14 place-items-center rounded-full bg-black/55 text-white">
            <svg viewBox="0 0 48 48" className={`absolute inset-0 size-full -rotate-90 ${waiting ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true">
              <circle cx="24" cy="24" r="21" stroke="currentColor" opacity=".25" strokeWidth="2.5" fill="none" />
              <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none"
                pathLength="100" strokeDasharray="100" strokeDashoffset={waiting ? 32 : 100 - progress} />
            </svg>
            <span className="text-xs font-semibold tabular-nums">{waiting ? '…' : `${progress}%`}</span>
          </div>
        </div>
      )}
    </div>
  )
}

function useStableAction(action) {
  const latest = useRef(action)
  useLayoutEffect(() => { latest.current = action }, [action])
  return useCallback((...args) => latest.current(...args), [])
}

const DaisyMessageItem = memo(function DaisyMessageItem({ message, isMine, currentUserId, onEdit, onDelete, onPreview, onReply, onReact, onForward, onJump, onMenu }) {
  const gesture = useRef(null)
  function cancelGesture() {
    clearTimeout(gesture.current?.timer)
    gesture.current = null
  }
  useEffect(() => cancelGesture, [])
  function touchStart(event) {
    cancelGesture()
    if (message.pending || message.deleted || event.touches.length !== 1 || event.target.closest('button,video')) return
    const { clientX: x, clientY: y } = event.touches[0]
    gesture.current = { x, y, timer: setTimeout(() => {
      cancelGesture()
      onMenu(message)
    }, 500) }
  }
  function touchMove(event) {
    const start = gesture.current
    if (!start) return
    const point = event.touches[0]
    if (Math.abs(point.clientY - start.y) > 24) return cancelGesture()
    const distance = Math.abs(point.clientX - start.x)
    if (distance > 8) clearTimeout(start.timer)
    if (distance > 64) {
      cancelGesture()
      onReply(message)
    }
  }
  const [reactOpen, setReactOpen] = useState(false)
  const media = !message.deleted && message.mediaUrl && ['image', 'gif', 'video'].includes(message.kind)
  const content = message.deleted
    ? 'Xabar o‘chirildi'
    : media
      ? <ChatMedia message={message} onPreview={onPreview} />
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
    <div data-message-id={message._id} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={cancelGesture} onTouchCancel={cancelGesture}
      onContextMenu={event => { if (!message.pending && !message.deleted) { event.preventDefault(); onMenu(message) } }}
      className={`chat-entry group chat ${isMine ? 'chat-end' : 'chat-start'}`}>
      <div className="chat-header px-1 text-xs leading-none text-base-content/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"><time dateTime={message.createdAt}>{message.createdAt ? new Intl.DateTimeFormat('uz-UZ', { hour: '2-digit', minute: '2-digit' }).format(new Date(message.createdAt)) : ''}</time></div>
      <div className={`chat-bubble relative whitespace-pre-wrap break-words text-base ${media ? 'chat-media-bubble' : 'max-w-[90%] px-4 py-2 sm:max-w-[75%]'} ${message.deleted ? 'italic opacity-70' : isMine ? 'chat-bubble-primary' : 'chat-bubble-neutral'}`}>
        {message.replyTo && !message.deleted && (
          <button type="button" onClick={() => onJump(message.replyTo._id)} className={`block w-full text-left mb-1.5 rounded-lg border-l-2 px-2.5 py-1 text-xs ${isMine ? 'border-primary-content/60 bg-primary-content/15 text-primary-content/90' : 'border-primary bg-base-100/20 text-base-content/80'}`}>
            {formatReplyPreview(message.replyTo)}
          </button>
        )}
        {content}
        {!message.deleted && message.kind !== 'text' && message.text && <p className={media ? 'chat-caption' : 'mt-2'}>{message.text}</p>}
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
      {message.pending ? <span className="chat-footer text-xs opacity-60">Yuborilmoqda…</span> :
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
      </div>}
    </div>
  )
})

function ConversationRow({ person, unread, active, blocked, pinned, muted, online, lastMessage, onSelect, onMenu }) {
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
        {!active && unread > 0 && <span className="badge badge-primary badge-sm" aria-label={`${unread} ta o‘qilmagan`}>{unread}</span>}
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
  const [menuMessage, setMenuMessage] = useState(null)
  const [attachment, setAttachment] = useState(null)
  const [failed, setFailed] = useState([])
  const [outbox, setOutbox] = useState([])
  const confirmedIds = useRef(new Set())
  const [showBottom, setShowBottom] = useState(false)
  const [more, setMore] = useState(false)
  const [paging, setPaging] = useState(false)
  const pageRequest = useRef(null)
  const scrollAnchor = useRef(null)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  const listRequest = useRef(0)
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [drafts, setDrafts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(chatStorageKey('drafts', user._id)) || '{}') || {} }
    catch { return {} }
  })
  const text = drafts[selected?._id] || ''
  function updateDraft(id, value, expected) {
    setDrafts(previous => {
      if (expected !== undefined && previous[id] !== expected) return previous
      const next = { ...previous }
      if (value) next[id] = value
      else delete next[id]
      return next
    })
  }
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [emojiCategory, setEmojiCategory] = useState(0)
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
  const [readingFile, setReadingFile] = useState(false)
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

  const refreshList = useCallback(() => {
    const sequence = ++listRequest.current
    return request('/messages').then(chats => {
      if (sequence !== listRequest.current) return
      setBlockedIds(new Set(chats.blockedUserIds || []))
      setConversations(chats.conversations)
      setError('')
    }).catch(e => {
      if (sequence === listRequest.current) setError(e.message || "Server bilan bog'lanib bo'lmadi")
    }).finally(() => setLoading(false))
  }, [request])

  const refreshHistory = useCallback(async (id, snapshot = []) => {
    const sequence = ++historyRequest.current
    try {
      const data = await request(`/messages/${id}?limit=30`)
      // A long disconnect can leave more than a page of unseen messages.
      const known = new Set(snapshot.map(item => item._id))
      while (known.size && data.hasMore && !data.messages.some(item => known.has(item._id))) {
        if (historyRequest.current !== sequence) return
        const older = await request(`/messages/${id}?limit=30&before=${data.messages[0]._id}`)
        data.messages.unshift(...older.messages)
        data.hasMore = older.hasMore
      }
      if (selectedId.current === id && historyRequest.current === sequence) {
        if (!snapshot.length || !data.hasMore) setMore(data.hasMore)
        setConversations(rows => rows.map(row => row.user._id === id ? { ...row, unreadCount: 0 } : row))
        setMessages(previous => {
          const current = previous.filter(item =>
            (String(item.from) === String(user._id) && String(item.to) === String(id)) ||
            (String(item.from) === String(id) && String(item.to) === String(user._id))
          )
          const byId = new Map(data.messages.map(item => [item._id, item]))
          // Preserve only changes received while this request was in flight.
          const before = new Map(snapshot.map(item => [item._id, item]))
          for (const item of current) {
            if (!byId.has(item._id) || before.get(item._id) !== item) byId.set(item._id, item)
          }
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

  const appendMessage = useCallback(message => {
    if (!message?._id) return
    if (message.clientId) setOutbox(rows => rows.filter(item => item.clientId !== message.clientId))
    setMessages(previous => previous.some(item => item._id === message._id) ? previous : [...previous, message])
  }, [])

  const updateConversationPreview = useCallback((otherUser, message) => {
    if (!otherUser?._id || !message) return
    setConversations(previous => {
      const rest = previous.filter(item => String(item.user._id) !== String(otherUser._id))
      const old = previous.find(item => item.user._id === otherUser._id)
      const received = message.from === otherUser._id && old?.lastMessage?._id !== message._id
      const unreadCount = selectedId.current === otherUser._id ? 0 : (old?.unreadCount || 0) + Number(received)
      return [{ user: otherUser, lastMessage: message, unreadCount }, ...rest]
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
      if (payload.clientId && payload.from === user._id) {
        confirmedIds.current.add(payload.clientId)
        if (confirmedIds.current.size > 128) confirmedIds.current.delete(confirmedIds.current.values().next().value)
      }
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
    if (selected) refreshHistory(selected._id, messages)
  }, [appendMessage, conversations, messages, refreshList, refreshHistory, request, selected, updateConversationPreview, user._id])
  const onTyping = useCallback(event => {
    if (selectedId.current === event.from) setTyping(event.isTyping)
  }, [])
  const { connected, onlineUsers, lastSeenByUser, sendTyping, sendText, supportsMultipart } = useChatSocket(token, onEvent, onTyping)

  const stopTyping = useCallback(() => {
    if (!selectedId.current) return
    sendTyping(selectedId.current, false)
    setTyping(false)
    if (typingTimer.current) clearTimeout(typingTimer.current)
  }, [sendTyping])

  const selectPerson = useCallback((person, messageId = null) => {
    stopTyping()
    pendingMessageId.current = messageId
    stickToBottom.current = true
    selectedId.current = person?._id || null
    historyRequest.current++
    pageRequest.current = null
    scrollAnchor.current = null
    setMore(false)
    setPaging(false)
    setShowBottom(false)
    setAttachment(null)
    setMenuMessage(null)
    setGalleryOpen(false)
    setSearchOpen(false)
    setSelected(person)
    setTyping(false)
    setEditingId(null)
    setReplyTo(null)
    setDeleteTargetId(null)
    setSearch('')
    setMessages([])
    setHistoryLoading(Boolean(person))
    if (person) refreshHistory(person._id)
  }, [refreshHistory, stopTyping])

  useEffect(() => {
    if (!linkedUserId) return
    const controller = new AbortController()
    request('/users', { signal: controller.signal }).then(({ users }) => {
      if (controller.signal.aborted) return
      const person = users.find(item => String(item._id) === linkedUserId && item._id !== user._id)
      if (person) selectPerson(person, searchParams.get('message'))
      else setError('Foydalanuvchi topilmadi')
      setSearchParams({}, { replace: true })
    }).catch(e => {
      if (!controller.signal.aborted) setError(e.message)
    })
    return () => controller.abort()
  }, [linkedUserId, request, searchParams, selectPerson, setSearchParams, user._id])

  function changeText(event) {
    const value = event.target.value
    updateDraft(selected._id, value)
    if (!selectedId.current) return
    sendTyping(selectedId.current, Boolean(value.trim()))
    if (typingTimer.current) clearTimeout(typingTimer.current)
    if (value.trim()) typingTimer.current = setTimeout(stopTyping, 1400)
  }

  function addEmoji(emoji) {
    updateDraft(selected._id, text + emoji)
    setEmojiOpen(false)
  }

  function dismissFailure(clientId) {
    setFailed(rows => rows.filter(entry => entry.body.clientId !== clientId))
  }

  async function deliver(person, body) {
    const isText = body.kind === 'text'
    dismissFailure(body.clientId)
    setOutbox(rows => [...rows, {
      ...body, _id: body.clientId, from: user._id, to: person._id, pending: true,
      replyTo: replyTo?._id === body.replyTo ? replyTo : null, createdAt: new Date().toISOString(),
    }])
    if (isText) updateDraft(person._id, '', body.text)
    else setAttachment(null)
    setReplyTo(current => current?._id === body.replyTo ? null : current)
    try {
      const ack = isText ? await sendText(person._id, body) : null
      if (isText && confirmedIds.current.has(body.clientId)) return
      if (ack?.status === 401) dispatch(logout())
      if (ack && ack.status >= 400) throw new Error(ack.message)
      const path = `/messages/${person._id}`
      const data = ack || (isText
        ? await request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        : await uploadMedia(API_URL + path, token, body, supportsMultipart(), progress => {
            setOutbox(rows => rows.map(item => item.clientId === body.clientId ? { ...item, progress } : item))
          }))
      if (confirmedIds.current.has(body.clientId)) return
      if (selectedId.current === person._id) appendMessage(data.message)
      updateConversationPreview(person, data.message)
    } catch (e) {
      if (confirmedIds.current.has(body.clientId)) return
      if (e.status === 401) dispatch(logout())
      setFailed(rows => [...rows, { to: person._id, body, error: online ? e.message : 'Internet yo‘q' }])
    } finally {
      setOutbox(rows => rows.filter(item => item.clientId !== body.clientId))
    }
  }

  function send(event) {
    event.preventDefault()
    if (!selected || readingFile || (!attachment && !text.trim())) return
    stopTyping()
    const body = { ...(attachment || { kind: 'text', text }), replyTo: replyTo?._id || null }
    const prior = failed.find(item => item.to === selected._id && item.body.text === body.text)?.body
    stickToBottom.current = true
    const same = prior && ['kind', 'text', 'mediaUrl', 'replyTo'].every(key => prior[key] === body[key])
    body.clientId = same ? prior.clientId : Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    deliver(selected, body)
  }

  async function sendMedia(event) {
    let file = event.target.files?.[0]
    event.target.value = ''
    if (!file || readingFile || !selected) return
    if (!file.type || file.type === 'application/octet-stream') {
      const types = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
        gif: 'image/gif', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }
      const type = types[file.name.split('.').pop().toLowerCase()]
      if (type) file = new File([file], file.name, { type })
    }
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
    setReadingFile(true)
    try {
      const mediaUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'))
        reader.readAsDataURL(file)
      })
      if (selectedId.current === selected._id) {
        setAttachment({ file, kind: isImage ? 'image' : 'video', mediaUrl, text: '' })
      }
    } catch (e) { setError(e.message || 'Media yuborilmadi') }
    finally { setReadingFile(false) }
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
    const original = messages.find(item => item._id === messageId)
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
      if (selectedId.current !== selected?._id) return
      if (original) setMessages(current => current.map(item =>
        item._id === messageId ? { ...item, reactions: original.reactions } : item
      ))
      setError(e.message || 'Reaksiya qo‘shilmadi')
    }
  }

  useEffect(() => {
    try { localStorage.setItem(chatStorageKey('drafts', user._id), JSON.stringify(drafts)) }
    catch { /* Storage may be unavailable. */ }
  }, [drafts, user._id])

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
      if (selectedId.current === targetUser._id) appendMessage(data.message)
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
      if (selectedId.current === person._id) {
        selectPerson(null)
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
  const visibleMessages = useMemo(() => {
    const pending = outbox.filter(item => item.to === selected?._id)
    const all = pending.length ? [...messages, ...pending] : messages
    const query = search.trim().toLowerCase()
    return query ? all.filter(message => message.text?.toLowerCase().includes(query)) : all
  }, [messages, outbox, selected, search])
  const availablePeople = newChatPeople
  const loadOlder = useCallback(async () => {
    const first = messages[0]?._id
    if (!first || !more || pageRequest.current || !selected) return
    const cursor = { first }
    pageRequest.current = cursor
    setPaging(true)
    try {
      const data = await request(`/messages/${selected._id}?limit=30&before=${first}`)
      if (pageRequest.current !== cursor) return
      const box = messagesListRef.current
      if (box) scrollAnchor.current = box.scrollHeight - box.scrollTop
      stickToBottom.current = false
      setMessages(current => {
        const ids = new Set(current.map(item => item._id))
        return [...data.messages.filter(item => !ids.has(item._id)), ...current]
      })
      setMore(data.hasMore)
    } catch (e) {
      if (pageRequest.current === cursor) {
        pendingMessageId.current = null
        setError(e.message)
      }
    } finally {
      if (pageRequest.current === cursor) {
        pageRequest.current = null
        setPaging(false)
      }
    }
  }, [messages, more, request, selected])

  useLayoutEffect(() => {
    const box = messagesListRef.current
    if (box && scrollAnchor.current !== null) {
      box.scrollTop = box.scrollHeight - scrollAnchor.current
      scrollAnchor.current = null
    }
  }, [messages])

  function jump(id) {
    const target = messagesListRef.current?.querySelector(`[data-message-id="${id}"]`)
    if (target) {
      target.scrollIntoView({ block: 'center' })
      target.animate([{ backgroundColor: 'rgba(99,102,241,.28)' }, { backgroundColor: 'transparent' }], 1200)
      pendingMessageId.current = null
      return
    }
    pendingMessageId.current = id
    setSearch('')
    loadOlder()
  }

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
      target.animate([{ backgroundColor: 'rgba(99,102,241,.28)' }, { backgroundColor: 'transparent' }], 1200)
      stickToBottom.current = false
      pendingMessageId.current = null
    }
    else if (more && !paging) {
      const frame = requestAnimationFrame(loadOlder)
      return () => cancelAnimationFrame(frame)
    }
    else if (!more && messages.length) pendingMessageId.current = null
  }, [historyLoading, visibleMessages, more, paging, loadOlder, messages.length])

  const retries = failed.filter(item => item.to === selected?._id)
  const handleJump = useStableAction(jump)
  const handleReaction = useStableAction(reactToMessage)
  const handleEdit = useCallback(item => { setEditingId(item._id); setEditText(item.text) }, [])
  return (
    <section className="chat-panel w-full">
      <div className="mb-4 flex items-center justify-between"><h1 className="text-balance text-2xl font-semibold">Chat</h1><span className={`badge gap-1.5 ${online && connected ? 'badge-success badge-outline' : 'badge-ghost'}`}><span className={`size-2 rounded-full ${connected ? 'bg-success' : 'bg-base-content/40'}`} aria-hidden="true" />{!online ? 'Internet yo‘q' : connected ? 'Ulangan' : 'Qayta ulanmoqda…'}</span></div>
      {error && <div role="alert" className="alert alert-error mb-4"><span>{error}</span><button className="btn btn-sm" onClick={refreshList}>Qayta urinish</button></div>}
      <div className="grid h-[calc(100dvh-8.5rem)] min-h-[32rem] max-h-[56rem] min-w-0 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm sm:min-h-[36rem] md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <aside className={`${selected ? 'hidden md:block' : 'block'} min-w-0 overflow-y-auto border-b border-base-300 p-3 md:border-b-0 md:border-r md:p-4`}>
          <div className="mb-3 flex items-center justify-between px-2"><h2 className="font-semibold">Suhbatlar</h2><button type="button" className="btn btn-ghost btn-sm btn-circle" aria-label="Yangi suhbat" title="Yangi suhbat" onClick={() => { setNewChatLoading(true); setNewChatError(''); setNewChatOpen(true) }}><PiPlus aria-hidden="true" /></button></div>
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
                  unread={conversations.find(item => item.user._id === person._id)?.unreadCount}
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
            <div className="flex min-w-0 items-center gap-3 border-b border-base-300 p-3 sm:p-4"><button type="button" className="btn btn-ghost btn-sm btn-square md:hidden" aria-label="Suhbatlar ro'yxatiga qaytish" onClick={() => { selectPerson(null) }}><PiArrowLeft aria-hidden="true" /></button><Link to={`/profile/${selected.username}`} state={{ user: selected }} aria-label={`${selected.fullName} profilini ochish`} className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Avatar user={selected} size="sm" /><span className={`absolute right-0 bottom-0 size-3 rounded-full border-2 border-base-100 ${isOnline(selected) ? 'bg-success' : 'bg-base-300'}`} aria-hidden="true" /></Link><span className="min-w-0"><span className="block truncate font-semibold">{selected.fullName}</span><span className={`block text-xs ${isOnline(selected) ? 'text-success' : 'text-base-content/60'}`}>{typing ? 'Yozmoqda…' : isOnline(selected) ? 'Online' : formatLastSeen(lastSeenByUser[selected._id] || selected.lastSeen)}</span></span><div className="ml-auto flex items-center gap-1"><button type="button" className="btn btn-ghost btn-sm btn-square" aria-label="Media galereyasi" title="Media galereyasi" onClick={() => setGalleryOpen(true)}><PiImages aria-hidden="true" /></button><button type="button" className={`btn btn-ghost btn-sm btn-square ${searchOpen ? 'bg-base-200' : ''}`} aria-label="Chatdan qidirish" onClick={() => setSearchOpen(previous => !previous)}><PiMagnifyingGlass aria-hidden="true" /></button></div></div>
            {searchOpen && <div className="border-b border-base-300 p-3"><input autoFocus aria-label="Chatdan qidirish" className="input input-bordered input-sm w-full" value={search} onChange={event => setSearch(event.target.value)} placeholder="Xabarlardan qidiring…" /></div>}
            <div className="relative flex min-h-0 flex-1 flex-col">
            <div ref={messagesListRef} data-chat-list="" data-follow={!showBottom} onScroll={event => { const box = event.currentTarget; stickToBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80
              setShowBottom(!stickToBottom.current)
              if (box.scrollTop < 48 && !historyLoading) loadOlder()
            }} className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8" aria-live="polite">
              {more && <button className="btn btn-ghost btn-sm mx-auto flex" disabled={paging} onClick={loadOlder}>
                {paging ? 'Yuklanmoqda…' : 'Avvalgi xabarlar'}
              </button>}
              {historyLoading ? <div className="skeleton h-14 w-2/3" /> : visibleMessages.length === 0 && !typing ? <p className="text-base-content/60">{search ? 'Mos xabar topilmadi.' : 'Hali xabarlar yo\'q. Salom deb yozing!'}</p> : visibleMessages.map((message, index) => (
                <Fragment key={message.clientId || message._id}>
                  {(!index || dayLabel(visibleMessages[index - 1].createdAt) !== dayLabel(message.createdAt)) &&
                    <div className="divider text-xs text-base-content/60">{dayLabel(message.createdAt)}</div>}
                  <DaisyMessageItem onMenu={setMenuMessage} onJump={handleJump} message={message} isMine={String(message.from) === String(user._id)} currentUserId={user._id} onEdit={handleEdit} onDelete={setDeleteTargetId} onPreview={setPreviewMedia} onReply={setReplyTo} onReact={handleReaction} onForward={setForwardTarget} />
                </Fragment>
              ))}{typing && <div className="flex items-center text-sm text-base-content/60" aria-live="polite"><span className="chat-bubble bg-base-200 text-base-content"><span className="loading loading-dots loading-sm" aria-label="Foydalanuvchi yozmoqda" /></span></div>}</div>
              {showBottom && <button aria-label="Oxirgi xabarga tushish" className="btn btn-circle btn-primary absolute right-4 bottom-3 shadow-lg" onClick={() => {
                const box = messagesListRef.current
                box.scrollTop = box.scrollHeight
                setShowBottom(false)
                stickToBottom.current = true
              }}><PiArrowDown /></button>}
            </div>
            {retries.map(retry => <div key={retry.body.clientId} role="alert" className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm text-error">
              <span className="min-w-0 flex-1 truncate">Yuborilmadi · {retry.body.text || retry.body.kind} · {retry.error}</span>
              <button className="btn btn-sm" disabled={readingFile} onClick={() => deliver(selected, retry.body)}>Qayta yuborish</button>
              <button aria-label="Ogohlantirishni yopish" onClick={() => dismissFailure(retry.body.clientId)}><PiX /></button>
            </div>)}
            {replyTo && !editingId && (
              <div className="flex items-center justify-between gap-2 border-t border-base-300 bg-base-200/70 px-4 py-2 text-sm">
                <div className="min-w-0 truncate border-l-2 border-primary pl-2">
                  <span className="font-medium text-primary">Javob: </span>
                  <span className="text-base-content/70">{formatReplyPreview(replyTo)}</span>
                </div>
                <button type="button" className="btn btn-ghost btn-xs btn-circle" aria-label="Javobni bekor qilish" onClick={() => setReplyTo(null)}><PiX aria-hidden="true" /></button>
              </div>
            )}
            {editingId ? <form onSubmit={saveEdit} className="flex gap-2 border-t border-base-300 bg-base-200/50 p-3 sm:p-4"><input aria-label="Xabarni tahrirlash" className="input input-bordered min-w-0 flex-1" value={editText} onChange={event => setEditText(event.target.value)} /><button type="button" className="btn btn-ghost btn-square" aria-label="Bekor qilish" title="Bekor qilish" onClick={() => setEditingId(null)}><PiX aria-hidden="true" /></button><button className="btn btn-primary btn-square" aria-label="Saqlash" title="Saqlash"><PiCheck aria-hidden="true" /></button></form> : <form onSubmit={send} className="relative flex items-center gap-3 border-t border-base-300 bg-base-100 p-4 sm:p-6"><input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={sendMedia} /><button type="button" className="btn btn-circle btn-md shrink-0 border border-base-300 bg-base-200 text-xl hover:bg-base-300" aria-label="Rasm yoki video yuklash" title="Rasm (5MB) / Video (10MB)" disabled={readingFile} onClick={() => fileInputRef.current?.click()}><PiImage aria-hidden="true" /></button><button type="button" className="btn btn-circle btn-md shrink-0 border border-base-300 bg-base-200 text-xl hover:bg-base-300" aria-label="Emoji tanlash" onClick={() => setEmojiOpen(previous => !previous)}><PiSmiley aria-hidden="true" /></button><input aria-label="Xabar matni" name="message" autoComplete="off" className="input min-h-14 min-w-0 flex-1 rounded-2xl border-base-300 bg-base-200 px-5 text-base shadow-inner focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" value={text} maxLength={5000} onChange={changeText} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} placeholder="Xabar yozing…" /><button type="submit" className="chat-send-btn btn btn-circle btn-primary min-h-14 min-w-14 shrink-0 disabled:opacity-50" aria-label="Xabar yuborish" title="Xabar yuborish" disabled={readingFile || !text.trim()}>{readingFile ? <span className="loading loading-spinner loading-sm" aria-label="Yuborilmoqda" /> : <PiPaperPlaneTilt aria-hidden="true" className="text-xl" />}</button>{emojiOpen && <div className="chat-emoji-pop absolute bottom-full left-3 z-30 mb-2 w-72 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl"><div className="mb-2 flex gap-1 overflow-x-auto border-b border-base-200 pb-1.5">{EMOJI_CATEGORIES.map((cat, idx) => <button key={cat.label} type="button" className={`btn btn-xs ${emojiCategory === idx ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setEmojiCategory(idx)}>{cat.label}</button>)}</div><div className="grid grid-cols-8 gap-1">{EMOJI_CATEGORIES[emojiCategory].emojis.map(emoji => <button key={emoji} type="button" className="btn btn-ghost btn-sm text-xl" onClick={() => addEmoji(emoji)}>{emoji}</button>)}</div></div>}</form>}
          </>}
        </div>
      </div>
      {attachment && <dialog open className="modal modal-open" aria-label="Media ko‘rinishi">
        <form onSubmit={send} className="modal-box space-y-4">
          {attachment.kind === 'video' ? <video controls src={attachment.mediaUrl} className="mx-auto max-h-[48dvh]" /> :
            <img alt="Tanlangan rasm" src={attachment.mediaUrl} className="mx-auto max-h-[48dvh] rounded-xl" />}
          <input autoFocus className="input w-full" placeholder="Izoh yozing…" value={attachment.text} maxLength={5000}
            onChange={e => setAttachment({ ...attachment, text: e.target.value })} />
          <div className="modal-action">
            <button type="button" disabled={readingFile} className="btn" onClick={() => setAttachment(null)}>Bekor qilish</button>
            <button className="btn btn-primary" disabled={readingFile}>Yuborish</button>
          </div>
        </form>
      </dialog>}
      {menuMessage && <dialog open className="modal modal-open modal-bottom sm:modal-middle" aria-label="Xabar amallari">
        <div className="modal-box">
          <p className="truncate pb-3 text-sm opacity-60">{formatReplyPreview(menuMessage)}</p>
          <div className="menu w-full" onClick={() => setMenuMessage(null)}>
            <button className="btn btn-ghost justify-start" onClick={() => setReplyTo(menuMessage)}>Javob berish</button>
            <button className="btn btn-ghost justify-start" onClick={() => setForwardTarget(menuMessage)}>Yo‘naltirish</button>
            <button className="btn">Yopish</button>
          </div>
        </div>
        <div className="modal-backdrop" onClick={() => setMenuMessage(null)} />
      </dialog>}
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
            <input type="search" name="new-chat-search" aria-label="Foydalanuvchini qidirish" autoComplete="off" className="input input-bordered my-3 w-full" placeholder="Ism yoki username…" value={newChatSearch} onChange={event => { setNewChatLoading(true); setNewChatError(''); setNewChatSearch(event.target.value) }} />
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
            {more && <button className="btn btn-ghost btn-sm" disabled={paging} onClick={loadOlder}>
              {paging ? 'Yuklanmoqda…' : 'Eski xabarlardan media yuklash'}
            </button>}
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
