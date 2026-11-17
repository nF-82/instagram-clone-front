import { PiInstagramLogo, PiSignOut } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { logout } from './redux/userSlice'

function App() {
  const user = useSelector((state) => state.user.user)
  const dispatch = useDispatch()

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-base-100 px-4 py-10">
      <div className="w-full max-w-sm motion-safe:animate-rise">
        <PiInstagramLogo className="text-5xl text-primary" aria-hidden="true" />

        {user ? (
          <>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight">Salom, {user.fullName}</h1>
            <p className="mt-2 text-base-content/70">@{user.username}</p>
            <button
              className="btn btn-outline mt-8 transition-transform active:scale-[0.98]"
              onClick={() => dispatch(logout())}
            >
              <PiSignOut aria-hidden="true" />
              Chiqish
            </button>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight">Instagram clone</h1>
            <p className="mt-2 text-base-content/70">Davom etish uchun akkaunt yarating.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="btn btn-primary btn-lg text-base transition-transform active:scale-[0.98]"
              >
                Ro'yxatdan o'tish
              </Link>
              <Link
                to="/login"
                className="btn btn-outline btn-lg text-base transition-transform active:scale-[0.98]"
              >
                Kirish
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default App
