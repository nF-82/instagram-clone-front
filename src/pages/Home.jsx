import { useEffect, useState } from 'react'
import { PiCameraPlus, PiArrowClockwise } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import { logout } from '../redux/userSlice'

// grey blocks in the shape of the user list, shown while users are loading
function UsersSkeleton() {
  return (
    <ul className="flex flex-col gap-4">
      {[1, 2, 3, 4].map((n) => (
        <li key={n} className="flex animate-pulse items-center gap-3">
          <span className="size-12 rounded-full bg-base-300" />
          <span className="flex flex-col gap-2">
            <span className="h-3 w-28 rounded bg-base-300" />
            <span className="h-3 w-20 rounded bg-base-300" />
          </span>
        </li>
      ))}
    </ul>
  )
}

function Home() {
  const { user, token } = useSelector((state) => state.user)
  const dispatch = useDispatch()

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const getUsers = async () => {
    try {
      setLoading(true)
      setError('')

      // GET /users is protected: the token goes in the Authorization header
      const res = await fetch(`${API_URL}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()

      // token is wrong or expired: log out, MainLayout will open /login
      if (res.status === 401) {
        toast.error('Sessiya tugadi, qaytadan kiring')
        return dispatch(logout())
      }
      if (!res.ok) {
        return setError(data.message)
      }

      // do not show the logged-in user in the list
      setUsers(data.users.filter((item) => item._id !== user._id))
    } catch (error) {
      console.error(error)
      setError("Server bilan bog'lanib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getUsers()
  }, [])

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {/* Feed: no posts API yet, so we show the empty state */}
      <section className="motion-safe:animate-rise">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Salom, {user.fullName}</h1>

        <div className="mt-6 flex flex-col items-start gap-4 rounded-box border border-dashed border-base-300 p-8 sm:p-12">
          <span className="grid size-14 place-items-center rounded-box bg-primary text-3xl text-primary-content">
            <PiCameraPlus aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold">Lentangiz hozircha bo'sh</h2>
          <p className="max-w-md text-base-content/70">
            Odamlarni kuzatsangiz yoki o'zingiz rasm joylasangiz, postlar shu yerda chiqadi.
          </p>
        </div>
      </section>

      {/* People: data from GET /users */}
      <aside className="motion-safe:animate-rise" style={{ animationDelay: '120ms' }}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Odamlar</h2>
          {!loading && <span className="text-sm text-base-content/60">{users.length} ta</span>}
        </div>

        <div className="mt-4">
          {loading && <UsersSkeleton />}

          {!loading && error && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-error">{error}</p>
              <button className="btn btn-sm btn-outline" onClick={getUsers}>
                <PiArrowClockwise aria-hidden="true" />
                Qayta urinish
              </button>
            </div>
          )}

          {!loading && !error && users.length === 0 && (
            <p className="text-base-content/70">Hozircha boshqa foydalanuvchi yo'q. Do'stlaringizni taklif qiling.</p>
          )}

          {!loading && !error && users.length > 0 && (
            <ul className="flex flex-col gap-4">
              {users.map((item) => (
                <li key={item._id} className="flex items-center gap-3">
                  <Avatar user={item} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.fullName}</p>
                    <p className="truncate text-sm text-base-content/60">@{item.username}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}

export default Home
