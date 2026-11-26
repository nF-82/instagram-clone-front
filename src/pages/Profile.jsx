import { PiCamera, PiEnvelopeSimple, PiSignOut } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from '../components/Avatar'
import { logout } from '../redux/userSlice'

// posts and followers have no API yet, so the numbers are 0 for now
const stats = [
  { label: 'post', value: 0 },
  { label: 'kuzatuvchi', value: 0 },
  { label: 'kuzatilmoqda', value: 0 },
]

function Profile() {
  const user = useSelector((state) => state.user.user)
  const dispatch = useDispatch()

  return (
    <div className="mx-auto max-w-3xl motion-safe:animate-rise">
      <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <Avatar user={user} size="lg" />

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">@{user.username}</h1>
            <button
              className="btn btn-sm btn-ghost ml-auto transition-transform active:scale-[0.98] sm:ml-0"
              onClick={() => dispatch(logout())}
            >
              <PiSignOut aria-hidden="true" />
              Chiqish
            </button>
          </div>

          <p className="mt-1 text-lg">{user.fullName}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-base-content/60">
            <PiEnvelopeSimple aria-hidden="true" />
            {user.email}
          </p>

          <dl className="mt-5 flex gap-8">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <span className="text-xl font-semibold">{stat.value}</span>{' '}
                  <span className="text-base-content/60">{stat.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Posts: empty until we have a posts API */}
      <section className="mt-10 border-t border-base-300 pt-8">
        <h2 className="text-lg font-semibold">Postlar</h2>
        <div className="mt-4 flex flex-col items-start gap-3 rounded-box bg-base-200 p-8 sm:items-center sm:p-12 sm:text-center">
          <PiCamera className="text-4xl text-base-content/60" aria-hidden="true" />
          <p className="font-medium">Hali post joylamagansiz</p>
          <p className="max-w-sm text-sm text-base-content/70">Birinchi rasmingiz shu yerda paydo bo'ladi.</p>
        </div>
      </section>
    </div>
  )
}

export default Profile
