import { useEffect, useState } from 'react'
import { PiArrowLeft, PiCamera, PiEnvelopeSimple, PiSignOut } from 'react-icons/pi'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import { logout } from '../redux/userSlice'

const stats = [
  { label: 'post', value: 0 },
  { label: 'kuzatuvchi', value: 0 },
  { label: 'kuzatilmoqda', value: 0 },
]

function Profile() {
  const currentUser = useSelector(state => state.user.user)
  const token = useSelector(state => state.user.token)
  const dispatch = useDispatch()
  const { username } = useParams()
  const location = useLocation()
  const isOwnProfile = !username || username === currentUser.username
  const [profileUser, setProfileUser] = useState(isOwnProfile ? currentUser : location.state?.user || null)
  const [loading, setLoading] = useState(!isOwnProfile && !location.state?.user)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOwnProfile) {
      setProfileUser(currentUser)
      setLoading(false)
      return undefined
    }

    let cancelled = false
    async function loadProfile() {
      try {
        const response = await fetch(`${API_URL}/users`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await response.json()
        if (response.status === 401) { dispatch(logout()); return }
        if (!response.ok) throw new Error(data.message || 'Profilni yuklab bo\'lmadi')
        const found = data.users.find(item => item.username === username)
        if (!found) throw new Error('Foydalanuvchi topilmadi')
        if (!cancelled) setProfileUser(found)
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Profilni yuklab bo\'lmadi')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadProfile()
    return () => { cancelled = true }
  }, [currentUser, dispatch, isOwnProfile, token, username])

  if (loading) return <div className="skeleton mx-auto h-72 max-w-3xl" />
  if (error || !profileUser) return <div role="alert" className="alert alert-error">{error || 'Profil topilmadi'}</div>

  return (
    <div className="mx-auto max-w-3xl motion-safe:animate-rise">
      {username && <Link to="/chat" className="btn btn-ghost btn-sm mb-6"><PiArrowLeft aria-hidden="true" /> Chatga qaytish</Link>}
      <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <Avatar user={profileUser} size="lg" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">@{profileUser.username}</h1>
            {isOwnProfile && <button className="btn btn-sm btn-ghost ml-auto transition-transform active:scale-[0.98] sm:ml-0" onClick={() => dispatch(logout())}><PiSignOut aria-hidden="true" /> Chiqish</button>}
          </div>
          <p className="mt-1 text-lg">{profileUser.fullName}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-base-content/60"><PiEnvelopeSimple aria-hidden="true" />{profileUser.email}</p>
          <dl className="mt-5 flex gap-8">{stats.map(stat => <div key={stat.label}><dt className="sr-only">{stat.label}</dt><dd><span className="text-xl font-semibold">{stat.value}</span>{' '}<span className="text-base-content/60">{stat.label}</span></dd></div>)}</dl>
        </div>
      </section>
      <section className="mt-10 border-t border-base-300 pt-8">
        <h2 className="text-lg font-semibold">Postlar</h2>
        <div className="mt-4 flex flex-col items-start gap-3 rounded-box bg-base-200 p-8 sm:items-center sm:p-12 sm:text-center"><PiCamera className="text-4xl text-base-content/60" aria-hidden="true" /><p className="font-medium">Hali postlar mavjud emas</p><p className="max-w-sm text-sm text-base-content/70">Postlar shu yerda ko‘rinadi.</p></div>
      </section>
    </div>
  )
}

export default Profile
