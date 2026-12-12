// "5 daq", "3 soat", "2 kun", then a date
export function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000)
  if (seconds < 60) return 'hozirgina'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} daq`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} soat`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} kun`
  return new Date(date).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
}
