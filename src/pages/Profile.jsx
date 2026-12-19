import { useEffect, useState } from 'react'
import { PiArrowLeft, PiCamera, PiFilmStrip, PiGridFour, PiSignOut, PiUserPlus, PiUserCheck } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import { logout } from '../redux/userSlice'

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <div className="size-24 rounded-full bg-base-300 sm:size-32" />
        <div className="flex-1 space-y-3">
          <div className="h-6 w-40 rounded bg-base-300" />
          <div className="h-4 w-28 rounded bg-base-300" />
          <div className="flex gap-8 pt-2">
            <div className="h-5 w-16 rounded bg-base-300" />
            <div className="h-5 w-20 rounded bg-base-300" />
            <div className="h-5 w-24 rounded bg-base-300" />
          </div>
        </div>
      </div>
      <div className="mt-10 grid grid-cols-3 gap-1 sm:gap-2">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="aspect-square bg-base-300" />
        ))}
      </div>
    </div>
  )
}

function Profile() {
  const { username } = useParams()
  const currentUser = useSelector((state) => state.user.user)
  const token = useSelector((state) => state.user.token)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [reels, setReels] = useState([])
  const [tab, setTab] = useState('posts')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [followLoading, setFollowLoading] = useState(false)

  const targetUsername = username || currentUser?.username

  const authFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    })
    const data = await res.json()
    if (res.status === 401) {
      toast.error('Sessiya tugadi, qaytadan kiring')
      dispatch(logout())
      return null
    }
    if (!res.ok) {
      throw new Error(data.message || "Xatolik yuz berdi")
    }
    return data
  }

  const loadProfile = async () => {
    if (!targetUsername) return
    try {
      setLoading(true)
      setError('')
      const data = await authFetch(`${API_URL}/users/profile/${encodeURIComponent(targetUsername)}`)
      if (!data) return
      setProfile(data.profile)

      const [postsData, reelsData] = await Promise.all([
        authFetch(`${API_URL}/posts/user/${data.profile._id}`),
        authFetch(`${API_URL}/reels/user/${data.profile._id}`)
      ])
      if (!postsData || !reelsData) return
      setPosts(postsData.posts || [])
      setReels(reelsData.reels || [])
    } catch (err) {
      console.error(err)
      setError(err.message || "Server bilan bog'lanib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setTab('posts')
    loadProfile()
  }, [targetUsername])

  const handleFollow = async () => {
    if (!profile || followLoading) return
    try {
      setFollowLoading(true)
      const res = await fetch(`${API_URL}/users/${profile._id}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.status === 401) {
        toast.error('Sessiya tugadi, qaytadan kiring')
        return dispatch(logout())
      }
      if (!res.ok) {
        return toast.error(data.message || "Xatolik yuz berdi")
      }
      setProfile((prev) => ({
        ...prev,
        isFollowing: data.following,
        followersCount: data.followersCount
      }))
    } catch (err) {
      console.error(err)
      toast.error("Server bilan bog'lanib bo'lmadi")
    } finally {
      setFollowLoading(false)
    }
  }

  if (loading) return <ProfileSkeleton />

  if (error) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center">
        <p className="text-error">{error}</p>
        <button className="btn btn-outline btn-sm mt-4" onClick={loadProfile}>Qayta urinish</button>
      </div>
    )
  }

  if (!profile) return null

  const isOwn = profile.isOwnProfile
  const stats = [
    { label: 'post', value: profile.postsCount ?? 0 },
    { label: 'kuzatuvchi', value: profile.followersCount ?? 0 },
    { label: 'kuzatilmoqda', value: profile.followingCount ?? 0 }
  ]

  const items = tab === 'posts' ? posts : reels

  return (
    <div className="mx-auto max-w-3xl motion-safe:animate-rise">
      {username && <Link to="/chat" className="btn btn-ghost btn-sm mb-6"><PiArrowLeft aria-hidden="true" /> Chatga qaytish</Link>}
      <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
        <Avatar user={profile} size="lg" />

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">@{profile.username}</h1>
            {isOwn ? (
              <button
                className="btn btn-sm btn-ghost ml-auto transition-transform active:scale-[0.98] sm:ml-0"
                onClick={() => dispatch(logout())}
              >
                <PiSignOut aria-hidden="true" />
                Chiqish
              </button>
            ) : (
              <button
                className={`btn btn-sm ml-auto transition-transform active:scale-[0.98] sm:ml-0 ${profile.isFollowing ? 'btn-outline' : 'btn-primary'}`}
                onClick={handleFollow}
                disabled={followLoading}
              >
                {followLoading ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : profile.isFollowing ? (
                  <PiUserCheck aria-hidden="true" />
                ) : (
                  <PiUserPlus aria-hidden="true" />
                )}
                {profile.isFollowing ? 'Kuzatilmoqda' : 'Kuzatish'}
              </button>
            )}
          </div>

          <p className="mt-1 text-lg">{profile.fullName}</p>
          {isOwn && <p className="mt-1 text-sm text-base-content/60">{profile.email}</p>}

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

      <section className="mt-10 border-t border-base-300 pt-4">
        <div className="flex justify-center gap-2">
          <button
            className={`btn btn-sm ${tab === 'posts' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('posts')}
          >
            <PiGridFour aria-hidden="true" />
            Postlar
          </button>
          <button
            className={`btn btn-sm ${tab === 'reels' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('reels')}
          >
            <PiFilmStrip aria-hidden="true" />
            Reels
          </button>
        </div>

        {items.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-3 rounded-box bg-base-200 p-8 sm:items-center sm:p-12 sm:text-center">
            {tab === 'posts' ? (
              <PiCamera className="text-4xl text-base-content/60" aria-hidden="true" />
            ) : (
              <PiFilmStrip className="text-4xl text-base-content/60" aria-hidden="true" />
            )}
            <p className="font-medium">{tab === 'posts' ? 'Hali post yo\'q' : 'Hali reel yo\'q'}</p>
            <p className="max-w-sm text-sm text-base-content/70">
              {isOwn
                ? (tab === 'posts' ? "Birinchi postingiz shu yerda paydo bo'ladi." : "Birinchi reelingiz shu yerda paydo bo'ladi.")
                : (tab === 'posts' ? "Bu foydalanuvchi hali post joylamagan." : "Bu foydalanuvchi hali reel joylamagan.")}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-3 gap-1 sm:gap-2">
            {items.map((item) => (
              <div key={item._id} className="relative aspect-square overflow-hidden rounded-sm bg-base-300">
                {tab === 'posts' ? (
                  <img
                    src={item.image}
                    alt={item.caption || 'Post'}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <video
                    src={item.video}
                    className="h-full w-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                  />
                )}
                {tab === 'reels' && (
                  <span className="absolute right-2 top-2 rounded bg-black/50 p-1 text-white">
                    <PiFilmStrip aria-hidden="true" />
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Profile
