import { toast } from 'react-toastify'
import { labels, destination } from '../notificationLinks'
import {
  PiBell,
  PiBellFill,
  PiChatCircle,
  PiChatCircleFill,
  PiFilmStrip,
  PiFilmStripFill,
  PiHouse,
  PiHouseFill,
  PiMagnifyingGlass,
  PiMagnifyingGlassBold,
} from 'react-icons/pi'
import { useCallback } from 'react'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { API_URL } from '../config'
import Avatar from './Avatar'
import Logo from './Logo'
import useChatSocket from '../hooks/useChatSocket'

// menu items: every page has an outline icon and a filled icon for the active state
const links = [
  { to: '/', label: 'Bosh sahifa', icon: PiHouse, activeIcon: PiHouseFill },
  { to: '/search', label: 'Qidiruv', icon: PiMagnifyingGlass, activeIcon: PiMagnifyingGlassBold },
  { to: '/reels', label: 'Reels', icon: PiFilmStrip, activeIcon: PiFilmStripFill },
  { to: '/chat', label: 'Chat', icon: PiChatCircle, activeIcon: PiChatCircleFill },
  { to: '/notifications', label: 'Bildirishnomalar', icon: PiBell, activeIcon: PiBellFill },
]

let lastSoundAt = 0

function playNotificationSound() {
  const nowMs = Date.now()
  if (nowMs - lastSoundAt < 500) return
  lastSoundAt = nowMs
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    const context = new AudioContext()
    const now = context.currentTime
    const notes = [
      { freq: 987.77, start: 0, duration: 0.14 },
      { freq: 1174.66, start: 0.09, duration: 0.14 },
      { freq: 1567.98, start: 0.18, duration: 0.28 },
    ]
    for (const { freq, start, duration } of notes) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'triangle'
      oscillator.frequency.setValueAtTime(freq, now + start)
      gain.gain.setValueAtTime(0.0001, now + start)
      gain.gain.exponentialRampToValueAtTime(0.45, now + start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(now + start)
      oscillator.stop(now + start + duration)
    }
    setTimeout(() => context.close().catch(() => {}), 650)
  } catch { /* Audio is optional and may be blocked by the browser. */ }
}

// Side menu item (computers): icon only, name in a tooltip on hover,
// active page = filled icon + green bar on the left edge.
// NavLink gives us isActive: true when its page is open right now.
function SideLink({ to, label, children }) {
  return (
    <NavLink
      to={to}
      end
      aria-label={label}
      className="tooltip tooltip-right relative flex w-full justify-center"
      data-tip={label}
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute top-1/2 left-0 h-7 w-1 -translate-y-1/2 rounded-r-full bg-primary" />}
          <span
            className={`grid size-11 place-items-center rounded-field text-2xl transition-colors hover:bg-base-content/10 ${
              isActive ? 'text-base-content' : 'text-base-content/60 hover:text-base-content'
            }`}
          >
            {children(isActive)}
          </span>
        </>
      )}
    </NavLink>
  )
}

// Bottom dock item (phones): active page = icon in a green circle
function DockLink({ link }) {
  return (
    <NavLink
      to={link.to}
      end
      aria-label={link.label}
      className={({ isActive }) =>
        `grid size-11 place-items-center rounded-full text-2xl transition-colors ${
          isActive ? 'bg-primary text-primary-content' : 'hover:bg-neutral-content/10'
        }`
      }
    >
      {({ isActive }) => {
        const Icon = isActive ? link.activeIcon : link.icon
        return <Icon aria-hidden="true" />
      }}
    </NavLink>
  )
}

// Frame of every page after login:
// narrow side menu on computers, top bar + floating dock on phones.
// Without a token the user is sent to /login.
function MainLayout() {
  const { user, token } = useSelector((state) => state.user)
  const userId = user?._id
  const location = useLocation()
  const navigate = useNavigate()
  const [count, setUnreadNotifications] = useState(0)
  const unreadNotifications = location.pathname === '/notifications' ? 0 : count

  useEffect(() => {
    if (!token) return
    if (location.pathname === '/notifications') return
    fetch(`${API_URL}/notifications`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.notifications) {
          setUnreadNotifications(data.notifications.filter(n => !n.read).length)
        }
      })
      .catch(() => {})
  }, [token, location.pathname])

  const onSocketEvent = useCallback((event, payload) => {
    let muted = false
    try {
      const ids = JSON.parse(localStorage.getItem(`chat_muted_${userId}`) || '[]')
      const from = payload?.from?._id || payload?.from
      muted = ids.includes(String(from))
    } catch { /* Muting is optional when local storage is unavailable. */ }
    if (event === 'message' && payload?.from && String(payload.from) !== String(userId)) {
      if (muted || location.pathname.startsWith('/chat')) return
      playNotificationSound()
      const sender = { _id: payload.from, ...payload.sender, fullName: payload.sender?.fullName || 'Yangi xabar' }
      const media = { image: 'Rasm', gif: 'GIF', video: 'Video', audio: 'Audio' }[payload.kind]
      const preview = [media, payload.text].filter(Boolean).join(' · ') || 'Yangi xabar'
      const target = destination({ type: 'message', from: sender, targetId: payload._id })
      toast(
        <button type="button" className="flex min-w-0 w-full items-center gap-3 text-left" onClick={() => navigate(target)}>
          <Avatar user={sender} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 truncate">
              <strong className="truncate text-sm font-semibold text-white">{sender.fullName || 'Yangi xabar'}</strong>
              {sender.username && <span className="truncate text-xs font-medium text-fuchsia-300">@{sender.username}</span>}
            </span>
            <span className="mt-0.5 line-clamp-2 whitespace-pre-wrap break-words text-xs text-slate-200">{preview}</span>
          </span>
        </button>,
        {
          toastId: `message-${payload._id}`,
          autoClose: 5000,
          className: '!rounded-2xl !bg-slate-900 !text-white !border !border-slate-700/80 !shadow-2xl !p-3',
          progressClassName: '!bg-gradient-to-r !from-fuchsia-500 !via-pink-500 !to-amber-400',
        }
      )
      return
    }
    if (event === 'notification') {
      if (!muted && payload?.type !== 'message') playNotificationSound()
      if (location.pathname !== '/notifications') {
        setUnreadNotifications(prev => prev + 1)
        if (!muted && payload && payload.type !== 'message') {
          toast(<button type="button" className="flex items-center gap-3 text-left" onClick={() => navigate(destination(payload))}>
            {payload.from && <Avatar user={payload.from} size="sm" />}
            <span className="text-xs text-slate-200"><strong className="text-sm font-semibold text-fuchsia-300">@{payload.from?.username || 'user'}</strong> {labels[payload.type]}</span>
          </button>, {
            toastId: payload._id,
            autoClose: 4500,
            className: '!rounded-2xl !bg-slate-900 !text-white !border !border-slate-700/80 !shadow-2xl !p-3',
            progressClassName: '!bg-gradient-to-r !from-fuchsia-500 !via-pink-500 !to-amber-400',
          })
        }
      }
      return
    }
  }, [userId, location.pathname, navigate])

  // Keep presence active while the user is signed in, not only on /chat.
  useChatSocket(token, onSocketEvent)

  if (!user || !token) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="min-h-[100dvh] bg-base-100">
      {/* side menu: computers and tablets (md and up) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-20 flex-col items-center border-r border-base-300 bg-base-100 py-5 md:flex">
        <Link to="/" aria-label="Bosh sahifa">
          <Logo iconOnly />
        </Link>

        <nav className="mt-10 flex w-full flex-col gap-2">
          {links.map((link) => (
            <SideLink key={link.to} to={link.to} label={link.label}>
              {(isActive) => {
                const Icon = isActive ? link.activeIcon : link.icon
                return (
                  <span className="relative inline-flex">
                    <Icon aria-hidden="true" />
                    {link.to === '/notifications' && unreadNotifications > 0 && (
                      <span className="badge badge-primary badge-xs absolute -top-1 -right-2 px-1 text-[10px]">
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                      </span>
                    )}
                  </span>
                )
              }}
            </SideLink>
          ))}
        </nav>

        {/* profile at the bottom of the menu */}
        <div className="mt-auto w-full">
          <SideLink to="/profile" label="Profil">
            {(isActive) => (
              <span className={`rounded-full ring-2 ring-offset-2 ring-offset-base-100 ${isActive ? 'ring-primary' : 'ring-transparent'}`}>
                <Avatar user={user} size="sm" />
              </span>
            )}
          </SideLink>
        </div>
      </aside>

      {/* top bar: phones only */}
      <header className="sticky top-0 z-20 border-b border-base-300 bg-base-100/90 backdrop-blur md:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <Link to="/" aria-label="Bosh sahifa">
            <Logo />
          </Link>
          <NavLink to="/profile" aria-label="Profil" className={({ isActive }) => `rounded-full ring-2 ring-offset-2 ring-offset-base-100 ${isActive ? 'ring-primary' : 'ring-transparent'}`}>
            <Avatar user={user} size="sm" />
          </NavLink>
        </div>
      </header>

      {/* md:pl-20: room for the side menu; pb-28: room for the bottom dock on phones */}
      <div className="md:pl-20">
        <main className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 md:pt-10 md:pb-12">
          <Outlet />
        </main>
      </div>

      {/* bottom dock: phones only */}
      <nav className="fixed inset-x-4 bottom-4 z-20 flex justify-between rounded-full bg-neutral p-1.5 text-neutral-content shadow-lg md:hidden">
        {links.map((link) => (
          <DockLink key={link.to} link={link} />
        ))}
      </nav>
    </div>
  )
}

export default MainLayout
