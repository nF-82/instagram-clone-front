import { PiInstagramLogo } from 'react-icons/pi'

// placeholder photos for the left side (picsum.photos gives the same photo for the same seed)
const photos = [
  { seed: 'insta-friends-trip', className: 'col-span-2 row-span-2' },
  { seed: 'insta-morning-coffee', className: '' },
  { seed: 'insta-city-evening', className: 'row-span-2' },
  { seed: 'insta-mountain-road', className: 'col-span-2' },
]

// Shared frame of the Register and Login pages:
// photos on the left, logo + title + {children} (the form) on the right
function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-[100dvh] bg-base-100 lg:grid-cols-2">
      {/* Left side: only on large screens */}
      <aside className="hidden bg-base-200 lg:flex lg:flex-col lg:justify-center lg:gap-8 lg:px-16 xl:px-24">
        <div className="max-w-md motion-safe:animate-rise">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Har bir lahza ulashishga arziydi
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-base-content/70">
            Rasm joylang, do'stlaringizni kuzating va ularning kunidan xabardor bo'ling.
          </p>
        </div>

        <div className="grid aspect-square w-full max-w-sm grid-cols-3 grid-rows-3 gap-3">
          {photos.map((photo, index) => (
            <img
              key={photo.seed}
              src={`https://picsum.photos/seed/${photo.seed}/600/600`}
              alt=""
              loading="lazy"
              style={{ animationDelay: `${150 + index * 90}ms` }}
              className={`h-full w-full rounded-box bg-base-300 object-cover motion-safe:animate-rise ${photo.className}`}
            />
          ))}
        </div>
      </aside>

      {/* Right side: the form */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm motion-safe:animate-rise">
          <PiInstagramLogo className="text-5xl text-primary" aria-hidden="true" />
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-base-content/70">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

export default AuthLayout
