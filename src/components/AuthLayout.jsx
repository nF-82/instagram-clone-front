import Logo from './Logo'

// placeholder photos for the right side (picsum.photos gives the same photo for the same seed).
// Three columns of different heights, so the wall looks like a real feed, not a table.
const columns = [
  ['lahza-street-market', 'lahza-sunset-roof', 'lahza-old-bicycle'],
  ['lahza-friends-tea', 'lahza-mountain-lake', 'lahza-city-night'],
  ['lahza-morning-bread', 'lahza-rainy-window', 'lahza-desert-road'],
]
const heights = ['h-56', 'h-72', 'h-48']

// Shared frame of the Register and Login pages:
// form on the left, photo wall on the right (only on large screens)
function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-[100dvh] bg-base-100 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Left side: the form */}
      <main className="flex flex-col px-4 py-8 sm:px-10 lg:px-16">
        <Logo />

        <div className="flex flex-1 items-center py-10">
          <div className="w-full max-w-sm motion-safe:animate-rise">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 text-base-content/70">{subtitle}</p>
            {children}
          </div>
        </div>
      </main>

      {/* Right side: dark photo wall, hidden on phones and tablets */}
      <aside className="relative hidden overflow-hidden bg-neutral lg:block">
        <div className="absolute inset-0 grid -rotate-6 scale-125 grid-cols-3 gap-4 p-4">
          {columns.map((column, colIndex) => (
            <div
              key={colIndex}
              className={`flex flex-col gap-4 ${colIndex === 1 ? '-mt-24' : ''}`}
            >
              {column.map((seed, index) => (
                <img
                  key={seed}
                  src={`https://picsum.photos/seed/${seed}/500/700`}
                  alt=""
                  loading="lazy"
                  style={{ animationDelay: `${120 + (colIndex * 3 + index) * 60}ms` }}
                  className={`w-full rounded-box bg-neutral-content/10 object-cover motion-safe:animate-rise ${heights[(colIndex + index) % 3]}`}
                />
              ))}
            </div>
          ))}
        </div>

        {/* dark fade at the bottom so the text stays readable */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral via-neutral/85 to-transparent px-12 pb-12 pt-40">
          <p className="max-w-md text-4xl font-semibold leading-tight tracking-tight text-neutral-content">
            Kuningizdagi eng yaxshi <span className="text-primary">lahzalar</span> bir joyda.
          </p>
        </div>
      </aside>
    </div>
  )
}

export default AuthLayout
