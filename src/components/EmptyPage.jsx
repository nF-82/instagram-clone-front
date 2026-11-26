// Placeholder for pages we have not built yet (Reels, Chat, Search, Notifications)
function EmptyPage({ icon: Icon, title, text }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-start justify-center gap-4 motion-safe:animate-rise sm:items-center sm:text-center">
      <span className="grid size-16 place-items-center rounded-box bg-base-200 text-3xl">
        <Icon aria-hidden="true" />
      </span>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-sm text-base-content/70">{text}</p>
    </div>
  )
}

export default EmptyPage
