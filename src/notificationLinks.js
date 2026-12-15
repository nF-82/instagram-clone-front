export const labels = {
  like: 'postingizni yoqtirdi',
  follow: 'sizga obuna bo‘ldi',
  message: 'sizga xabar yubordi',
  comment: 'postingizga izoh qoldirdi',
}

export function destination(item) {
  if (item.type === 'message') {
    const query = new URLSearchParams()
    if (item.from?._id) query.set('user', item.from._id)
    if (item.targetId) query.set('message', item.targetId)
    return `/chat?${query}`
  }
  if (item.type === 'follow' && item.from?.username) return `/profile/${encodeURIComponent(item.from.username)}`
  if (item.targetId) return `/notifications?post=${item._id}`
  return '/notifications'
}

export function dayLabel(value) {
  const date = new Date(value)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return 'Bugun'
  today.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Kecha'
  return date.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })
}
