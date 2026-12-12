import { useRef, useState } from 'react'
import { PiCaretLeftBold, PiCaretRightBold, PiImageBroken } from 'react-icons/pi'

// one photo with its own loading / broken state
function Slide({ src, alt, fit }) {
  const [loaded, setLoaded] = useState(false)
  const [broken, setBroken] = useState(false)

  return (
    <div className="relative size-full shrink-0 snap-center snap-always">
      {!loaded && !broken && <span className="absolute inset-0 animate-pulse bg-base-300" aria-hidden="true" />}
      {broken ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-base-content/60">
          <PiImageBroken className="text-4xl" aria-hidden="true" />
          <p className="text-sm">Rasm ochilmadi</p>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          draggable="false"
          onLoad={() => setLoaded(true)}
          onError={() => setBroken(true)}
          className={`size-full transition-opacity duration-500 ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  )
}

// Photos of a post, one at a time. Swipe (phones), arrows (computers, on hover),
// ← → keys when it has focus. One photo = just the photo, no controls.
// children: things drawn over the photo (for example the double-tap heart)
function Carousel({ images, alt, fit = 'cover', className = '', onDoubleClick, children }) {
  const track = useRef(null)
  const [index, setIndex] = useState(0)
  const many = images.length > 1

  const goTo = (target) => {
    const element = track.current
    const next = Math.max(0, Math.min(images.length - 1, target))
    element.scrollTo({ left: next * element.clientWidth, behavior: 'smooth' })
  }

  // the photo in the middle of the track is the current one
  const handleScroll = () => {
    const element = track.current
    setIndex(Math.round(element.scrollLeft / element.clientWidth))
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(index + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(index - 1)
    }
  }

  return (
    <div className={`group relative select-none overflow-hidden ${className}`}>
      <div
        ref={track}
        onScroll={many ? handleScroll : undefined}
        onKeyDown={many ? handleKeyDown : undefined}
        onDoubleClick={onDoubleClick}
        tabIndex={many ? 0 : undefined}
        aria-roledescription={many ? 'karusel' : undefined}
        aria-label={many ? `${images.length} ta rasm` : undefined}
        className="home-no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none"
      >
        {images.map((src, i) => (
          <Slide key={`${src}-${i}`} src={src} fit={fit} alt={many ? `${alt} (${i + 1}/${images.length})` : alt} />
        ))}
      </div>

      {many && (
        <>
          {/* which photo: "2/3" */}
          <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-sm">
            {index + 1}/{images.length}
          </span>

          {/* arrows: computers, shown on hover or keyboard focus */}
          {index > 0 && (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Oldingi rasm"
              className="absolute top-1/2 left-3 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-sm text-black shadow-md transition-opacity hover:bg-white focus-visible:opacity-100 sm:grid sm:opacity-0 sm:group-hover:opacity-100"
            >
              <PiCaretLeftBold aria-hidden="true" />
            </button>
          )}
          {index < images.length - 1 && (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Keyingi rasm"
              className="absolute top-1/2 right-3 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-sm text-black shadow-md transition-opacity hover:bg-white focus-visible:opacity-100 sm:grid sm:opacity-0 sm:group-hover:opacity-100"
            >
              <PiCaretRightBold aria-hidden="true" />
            </button>
          )}

          {/* dots: the current one stretches into a lime pill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full shadow-[0_0_4px_rgb(0_0_0/0.35)] transition-all duration-300 ${
                  i === index ? 'w-4 bg-primary' : 'w-1.5 bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}

      {children}
    </div>
  )
}

export default Carousel
