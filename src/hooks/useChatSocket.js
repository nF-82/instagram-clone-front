import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { API_URL } from '../config'

export default function useChatSocket(token, onRefresh, onTyping) {
  const callback = useRef(onRefresh)
  const typingCallback = useRef(onTyping)
  const socketRef = useRef(null)
  const [connected, setConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState(() => new Set())
  const [lastSeenByUser, setLastSeenByUser] = useState({})
  useEffect(() => { callback.current = onRefresh }, [onRefresh])
  useEffect(() => { typingCallback.current = onTyping }, [onTyping])
  useEffect(() => {
    if (!token) return
    const socket = io(API_URL || undefined, { transports: ['websocket'], auth: { token } })
    socketRef.current = socket
    socket.on('connect', () => { setConnected(true); callback.current?.('connect') })
    socket.on('chat:ready', capabilities => {
      socket.canSendText = true
      socket.multipart = capabilities?.multipart === true
    })
    socket.on('disconnect', () => { socket.canSendText = false; setConnected(false); setOnlineUsers(new Set()) })
    socket.on('message:new', message => callback.current?.('message', message))
    socket.on('message:updated', message => callback.current?.('message:updated', message))
    socket.on('messages:read', payload => callback.current?.('messages:read', payload))
    socket.on('notification:new', notification => callback.current?.('notification', notification))
    socket.on('typing', event => typingCallback.current?.(event))
    socket.on('presence:state', entries => {
      const users = Array.isArray(entries) ? entries : []
      setOnlineUsers(new Set(users.map(entry => String(entry.userId || entry))))
      setLastSeenByUser(Object.fromEntries(users.filter(entry => entry && typeof entry === 'object' && entry.lastSeen).map(entry => [String(entry.userId), entry.lastSeen])))
    })
    socket.on('presence:update', ({ userId, online, lastSeen }) => {
      setLastSeenByUser(previous => ({ ...previous, [String(userId)]: lastSeen || previous[String(userId)] || null }))
      setOnlineUsers(previous => {
      const next = new Set(previous)
      if (online) next.add(String(userId))
      else next.delete(String(userId))
        return next
      })
    })
    return () => { socketRef.current = null; socket.disconnect(); setOnlineUsers(new Set()); setLastSeenByUser({}) }
  }, [token])
  const sendTyping = useCallback((to, isTyping) => {
    socketRef.current?.emit('typing', { to, isTyping })
  }, [])
  const sendText = useCallback((to, body) => {
    const socket = socketRef.current
    if (!socket?.connected || !socket.canSendText) return null
    // On a lost acknowledgement the HTTP retry uses the same clientId.
    return new Promise(resolve => {
      socket.timeout(4000).emit('message:send', { ...body, to }, (error, result) => {
        resolve(error ? null : result)
      })
    })
  }, [])
  const supportsMultipart = useCallback(() => Boolean(socketRef.current?.multipart), [])
  return { connected, onlineUsers, lastSeenByUser, sendTyping, sendText, supportsMultipart }
}
