import ReelPlayer, {ShareReel} from './ReelPlayer'
import { Link } from 'react-router-dom'
import {PiBookmarkSimple,PiBookmarkSimpleFill,PiRepeat,PiEyeSlash,PiEye} from 'react-icons/pi'
import { useEffect, useRef, useState } from 'react'
import {
  PiArrowClockwise,
  PiChatCircle,
  PiHeart,
  PiHeartFill,
  PiPaperPlaneRight,
  PiSpeakerHigh,
  PiSpeakerSlash,
  PiTrash,
  PiX,
} from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import Avatar from '../components/Avatar'
import { API_URL } from '../config'
import { logout } from '../redux/userSlice'

function isMp4Url(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && url.pathname.toLowerCase().endsWith('.mp4')
  } catch {
    return false
  }
}

function Reels() {
  const { user, token } = useSelector((state) => state.user)
  const dispatch = useDispatch()
  const [reels, setReels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [soundOn, setSoundOn] = useState(false)
  const [commentsReel, setCommentsReel] = useState(null)
  const [comments, setComments] = useState([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState('')
  const [commentText, setCommentText] = useState('')
  const [commentSending, setCommentSending] = useState(false)
  const [pendingLike, setPendingLike] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [videoUrl, setVideoUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const [effect,setEffect]=useState('none')
  const [overlay,setOverlay]=useState('')
  const draftKey='reel-draft-'+user?._id
  const [file,setFile] = useState(null)
  const [preview,setPreview] = useState('')
  const [tab,setTab] = useState('Reels')
  const [share,setShare] = useState('')
  const [search,setSearch] = useState('')
  const tabs = ['Reels','Obunalar','Do‘stlar','Saqlangan','Repostlar','Meniki','Yashirin']
  const visible = reels.filter(r => {
    if (tab === 'Yashirin') return r.hidden
    if (r.hidden || ![true,r.following,r.friends,r.saved,r.reposted,r.user?._id === user?._id][tabs.indexOf(tab)]) return false
    return [r.caption,r.user?.username].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  })
  const feedKey = visible.map(r=>r._id).join(',')
  useEffect(()=>{
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[file])

  async function activity(reel,action) {
    const enabled = !reel[action]
    try {
      const res = await fetch(API_URL+'/reels/'+reel._id+'/activity',{
        method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({action,enabled})
      })
      if(res.status===401) return handleUnauthorized()
      if(!res.ok) throw Error()
      setReels(list=>list.map(r=>{
        if(action==='following' && r.user?._id===reel.user?._id) return {...r,following:enabled}
        if(r._id!==reel._id || r[action]===enabled) return r
        return {...r,[action]:enabled,views:(r.views||0)+(action==='viewed'?1:0),
          repostCount:(r.repostCount||0)+(action==='reposted'?(enabled?1:-1):0)}
      }))
    } catch {toast.error('Saqlanmadi')}
  }
  const commentsRequest = useRef(0)
  const feedRef = useRef(null)

  useEffect(() => () => {
    commentsRequest.current += 1
  }, [])

  useEffect(() => {
    let active = true

    const loadReels = async () => {
      try {
        setLoading(true)
        setError('')
        const response = await fetch(`${API_URL}/reels`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()

        if (response.status === 401) {
          toast.error('Sessiya tugadi, qaytadan kiring')
          return dispatch(logout())
        }
        if (!response.ok) {
          throw new Error(data.message || "Reellarni yuklab bo'lmadi")
        }
        if (active) {
          const id = new URLSearchParams(location.search).get('reel')
          setReels(data.reels.sort((a,b)=>Number(b._id===id)-Number(a._id===id)))
        }
      } catch (loadError) {
        if (active) setError(loadError.message || "Server bilan bog'lanib bo'lmadi")
      } finally {
        if (active) setLoading(false)
      }
    }

    loadReels()
    return () => {
      active = false
    }
  }, [dispatch, retry, token])

  useEffect(() => {
    const feed = feedRef.current
    if (!feed || createOpen || share) return
    const videos = Array.from(feed.querySelectorAll('article video'))
    let visibleVideo = null
    const updatePlayback = () => {
      for (const video of videos) {
        if (video === visibleVideo && !document.hidden) video.play().catch(() => {})
        else video.pause()
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= 0.65) visibleVideo = entry.target
          else if (entry.target === visibleVideo) visibleVideo = null
        }
        updatePlayback()
      },
      { threshold: 0.65 },
    )
    videos.forEach((video) => observer.observe(video))
    document.addEventListener('visibilitychange', updatePlayback)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', updatePlayback)
      videos.forEach((video) => video.pause())
    }
  }, [loading, feedKey, createOpen, share])

  const handleUnauthorized = () => {
    toast.error('Sessiya tugadi, qaytadan kiring')
    dispatch(logout())
  }

  const toggleLike = async (reel) => {
    if (pendingLike) return
    setPendingLike(reel._id)
    const wasLiked = reel.liked
    setReels((current) => current.map((item) => item._id === reel._id
      ? { ...item, liked: !wasLiked, likesCount: item.likesCount + (wasLiked ? -1 : 1) }
      : item))

    try {
      const response = await fetch(`${API_URL}/reels/${reel._id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (response.status === 401) return handleUnauthorized()
      if (!response.ok) throw new Error(data.message || "Like qo'yilmadi")

      setReels((current) => current.map((item) => item._id === reel._id
        ? { ...item, liked: data.liked, likesCount: data.likesCount }
        : item))
    } catch (likeError) {
      setReels((current) => current.map((item) => item._id === reel._id
        ? { ...item, liked: wasLiked, likesCount: item.likesCount + (wasLiked ? 1 : -1) }
        : item))
      toast.error(likeError.message || "Like qo'yilmadi")
    } finally {
      setPendingLike('')
    }
  }

  const openComments = async (reel) => {
    const request = ++commentsRequest.current
    setCommentsReel(reel)
    setCommentText('')
    setCommentSending(false)
    setComments([])
    setCommentsError('')
    setCommentsLoading(true)
    try {
      const response = await fetch(`${API_URL}/reels/${reel._id}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (request !== commentsRequest.current) return
      if (response.status === 401) return handleUnauthorized()
      if (!response.ok) throw new Error(data.message || "Izohlarni yuklab bo'lmadi")
      setComments(data.comments)
    } catch (commentsLoadError) {
      if (request === commentsRequest.current) setCommentsError(commentsLoadError.message || "Izohlarni yuklab bo'lmadi")
    } finally {
      if (request === commentsRequest.current) setCommentsLoading(false)
    }
  }

  const addComment = async (event) => {
    event.preventDefault()
    const text = commentText.trim()
    if (!text || text.length > 500 || !commentsReel || commentsLoading || commentSending) return

    const request = commentsRequest.current
    setCommentsError('')
    setCommentSending(true)
    try {
      const response = await fetch(`${API_URL}/reels/${commentsReel._id}/comments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      })
      const data = await response.json()
      if (response.status === 401) return handleUnauthorized()
      if (!response.ok) throw new Error(data.message || "Izoh qo'shilmadi")

      if (request === commentsRequest.current) {
        setComments((current) => [...current, data.comment])
        setCommentText('')
      }
      setReels((current) => current.map((reel) => reel._id === commentsReel._id
        ? { ...reel, commentsCount: reel.commentsCount + 1 }
        : reel))
    } catch (commentError) {
      if (request === commentsRequest.current) setCommentsError(commentError.message || "Izoh qo'shilmadi")
    } finally {
      if (request === commentsRequest.current) setCommentSending(false)
    }
  }

  const deleteReel = async (reel) => {
    if (!window.confirm("Bu reelni o'chirishni xohlaysizmi?")) return

    try {
      const response = await fetch(`${API_URL}/reels/${reel._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (response.status === 401) return handleUnauthorized()
      if (!response.ok) throw new Error(data.message || "Reel o'chirilmadi")
      setReels((current) => current.filter((item) => item._id !== reel._id))
      if (commentsReel?._id === reel._id) setCommentsReel(null)
    } catch (deleteError) {
      toast.error(deleteError.message || "Reel o'chirilmadi")
    }
  }

  const closeCreateForm = () => {
    if (creating) return
    setCreateOpen(false)
    setFile(null); setVideoUrl('')
    setCaption('')
    setCreateError('')
  }

  const publishReel = async (event) => {
    event.preventDefault()
    if (creating) return
    setCreateError('')

    if (!file && !isMp4Url(videoUrl.trim())) {
      setCreateError('MP4 video havolasini kiriting')
      return
    }

    if(file && file.size>50*1024*1024) return setCreateError('Maksimum 50 MB')
    setCreating(true)
    try {
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      if(file) {
        headers['Content-Type']=file.type==='video/webm'?'video/webm':'video/mp4'
        headers['X-Effect']=effect
        headers['X-Overlay']=encodeURIComponent(overlay)
        headers['X-Caption']=encodeURIComponent(caption.trim())
      }
      const body = file || JSON.stringify({ effect, overlay, video: videoUrl.trim(), caption: caption.trim() })

      const response = await fetch(`${API_URL}/reels` + (file?'/upload':''), { method: 'POST', headers, body })
      const data = await response.json()
      if (response.status === 401) return handleUnauthorized()
      if (!response.ok) throw new Error(data.message || "Reel joylanmadi")

      try {localStorage.removeItem(draftKey)} catch { /* storage unavailable */ }
      setEffect('none')
      setOverlay('')
      setTab('Reels')
      setSearch('')
      setReels((current) => [data.reel, ...current])
      requestAnimationFrame(() => feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' }))
      setCreateOpen(false)
      setFile(null); setVideoUrl('')
      setCaption('')
    } catch (publishError) {
      setCreateError(publishError.message || "Reel joylanmadi")
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Reels</h1>
        <button className="btn btn-primary btn-sm sm:btn-md" disabled={loading} onClick={() => { setCreateError('')
          try {
            const draft=JSON.parse(localStorage.getItem(draftKey)||'{}')
            setCaption(draft.caption||'')
            setVideoUrl(draft.videoUrl||'')
            setOverlay(draft.overlay||'')
            setEffect(draft.effect||'none')
          } catch {setCreateError('Qoralama ochilmadi')}
          setCreateOpen(true) }}>
          Video qo‘shish
        </button>
      </header>

      <div className="mb-3 flex items-center gap-2 overflow-x-auto">
        {tabs.map(t=><button key={t} className={'btn btn-sm rounded-full '+(tab===t?'btn-neutral':'btn-ghost')} onClick={()=>{setTab(t);feedRef.current?.scrollTo(0,0)}}>{t}</button>)}
        <input className="input input-sm min-w-32" placeholder="#teg, @profil" value={search} onChange={e=>setSearch(e.target.value.replace(/^@/,''))}/>
      </div>
      {share && <ShareReel id={share} token={token} close={()=>setShare('')}/>}
      {loading && (
        <div className="mx-auto flex h-[calc(100dvh-15rem)] min-h-96 max-w-3xl items-center justify-center" aria-label="Yuklanmoqda">
          <div className="flex w-full max-w-sm animate-pulse flex-col gap-4">
            <div className="aspect-9/16 rounded-box bg-base-300" />
            <div className="h-4 w-2/3 rounded bg-base-300" />
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 text-center">
          <p className="text-error">{error}</p>
          <button className="btn btn-outline" onClick={() => setRetry((current) => current + 1)}>
            <PiArrowClockwise aria-hidden="true" /> Qayta urinish
          </button>
        </div>
      )}

      {!loading && !error && visible.length === 0 && (
        <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-center">
          <h2 className="text-2xl font-semibold">Reellar hozircha yo'q</h2>
          <p className="text-base-content/65">Yangi videolar paydo bo'lganda shu yerda ko'rasiz.</p>
        </div>
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="mx-auto flex h-[calc(100dvh-15rem)] min-h-96 items-center justify-center gap-5 md:h-[calc(100dvh-11rem)]">
          <div ref={feedRef} className="h-full min-h-0 w-full max-w-108 overflow-y-auto overscroll-contain snap-y snap-mandatory rounded-box bg-neutral scrollbar-none">
        {visible.map((reel) => {
          const isOwner = reel.user?._id === user?._id
          const LikeIcon = reel.liked ? PiHeartFill : PiHeart

          return (
            <article
              key={reel._id}
              className="relative h-full min-h-full snap-start snap-always overflow-hidden bg-neutral text-neutral-content"
            >
              <ReelPlayer reel={reel} soundOn={soundOn} onLike={()=>toggleLike(reel)} onView={()=>activity(reel,'viewed')}/>
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/20" />

              <button
                className="btn btn-circle btn-sm btn-ghost absolute top-4 right-4 z-10 text-white"
                aria-label={soundOn ? 'Ovozni o\'chirish' : 'Ovozni yoqish'}
                onClick={() => setSoundOn((current) => !current)}
              >
                {soundOn ? <PiSpeakerHigh aria-hidden="true" /> : <PiSpeakerSlash aria-hidden="true" />}
              </button>

              <div className="absolute right-3 bottom-7 z-10 flex max-h-[78%] flex-col items-center gap-3 overflow-y-auto text-3xl">
                <button
                  className="flex flex-col items-center gap-1 text-white disabled:opacity-60"
                  aria-label={reel.liked ? 'Like bekor qilish' : 'Like qo\'yish'}
                  disabled={pendingLike === reel._id}
                  onClick={() => toggleLike(reel)}
                >
                  <LikeIcon className={`text-3xl ${reel.liked ? 'text-error' : ''}`} aria-hidden="true" />
                  <span className="text-sm font-medium">{reel.likesCount}</span>
                </button>
                <button
                  className="flex flex-col items-center gap-1 text-white"
                  aria-label="Izohlarni ochish"
                  onClick={() => openComments(reel)}
                >
                  <PiChatCircle className="text-3xl" aria-hidden="true" />
                  <span className="text-sm font-medium">{reel.commentsCount}</span>
                </button>
                <button aria-label="Repost" className={reel.reposted?'text-emerald-400':''} onClick={()=>activity(reel,'reposted')}><PiRepeat/><span className="block text-xs">{reel.repostCount||0}</span></button>
                <button aria-label="Ulashish" onClick={()=>setShare(reel._id)}><PiPaperPlaneRight/></button>
                <button aria-label="Saqlash" onClick={()=>activity(reel,'saved')}>{reel.saved?<PiBookmarkSimpleFill/>:<PiBookmarkSimple/>}</button>
                <button aria-label="Yashirish yoki qaytarish" onClick={()=>activity(reel,'hidden')}>{reel.hidden?<PiEye/>:<PiEyeSlash/>}</button>
                {isOwner && (
                  <button
                    className="btn btn-circle btn-sm btn-ghost text-white"
                    aria-label="Reelni o'chirish"
                    onClick={() => deleteReel(reel)}
                  >
                    <PiTrash className="text-xl" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="absolute right-16 bottom-5 left-5 z-10">
                <div className="mb-3 flex items-center gap-3">
                  <Avatar user={reel.user || { username: '', fullName: '?', avatar: '' }} size="sm" />
                  <Link className="truncate font-semibold" to={'/profile/'+reel.user?.username}>@{reel.user?.username}</Link>
                  {!isOwner && reel.user && <button className="rounded-lg border px-2 py-1 text-xs" onClick={()=>activity(reel,'following')}>{reel.following?'Obunadasiz':'Obuna'}</button>}
                </div>
                <p className="mb-1 text-xs">▶ {reel.views||0} · Original audio</p>
                {reel.caption && <p onClick={e=>e.currentTarget.classList.toggle('line-clamp-3')} className="line-clamp-3 max-h-28 overflow-auto wrap-anywhere text-sm">{reel.caption}</p>}
              </div>
            </article>
          )
        })}
      </div>

          {commentsReel && (
        <>
          <button
            className="fixed inset-0 z-20 bg-black/40 md:hidden"
            aria-label="Izohlarni yopish"
            onClick={() => setCommentsReel(null)}
          />
          <aside className="fixed inset-x-0 bottom-0 z-30 flex max-h-[75dvh] flex-col rounded-t-box border border-base-300 bg-base-100 md:static md:h-full md:max-h-full md:w-80 md:shrink-0 md:rounded-box">
            <header className="flex items-center justify-between border-b border-base-300 px-4 py-3">
              <h2 className="font-semibold">Izohlar</h2>
              <button className="btn btn-circle btn-ghost btn-sm" aria-label="Yopish" onClick={() => setCommentsReel(null)}>
                <PiX aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-32 flex-1 space-y-4 overflow-y-auto p-4">
              {commentsLoading && <span className="loading loading-spinner loading-md" aria-label="Yuklanmoqda" />}
              {!commentsLoading && commentsError && <p className="text-sm text-error">{commentsError}</p>}
              {!commentsLoading && !commentsError && comments.length === 0 && (
                <p className="text-sm text-base-content/60">Hozircha izohlar yo'q.</p>
              )}
              {!commentsLoading && comments.map((comment) => (
                <div key={comment._id} className="flex items-start gap-3">
                  <Avatar user={comment.user || { fullName: '?', avatar: '' }} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">@{comment.user?.username || 'foydalanuvchi'}</p>
                    <p className="wrap-break-word text-sm">{comment.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <form className="flex items-center gap-2 border-t border-base-300 p-3" onSubmit={addComment}>
              <input
                className="input input-bordered input-sm min-w-0 flex-1"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Izoh yozing..."
                aria-label="Izoh matni"
                maxLength={500}
                required
              />
              <button className="btn btn-primary btn-sm" type="submit" disabled={commentsLoading || commentSending || !commentText.trim()} aria-label="Izoh yuborish">
                <PiPaperPlaneRight aria-hidden="true" />
              </button>
            </form>
          </aside>
        </>
          )}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCreateForm()
          }}
        >
          <section className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-box border border-base-300 bg-base-100 p-5 shadow-xl sm:p-6" role="dialog" aria-modal="true" aria-labelledby="create-reel-title">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="create-reel-title" className="text-xl font-semibold">Video qo‘shish</h2>
              <button className="btn btn-circle btn-ghost btn-sm" type="button" aria-label="Yopish" disabled={creating} onClick={closeCreateForm}>
                <PiX aria-hidden="true" />
              </button>
            </div>

            <form className="flex flex-col gap-4" onSubmit={publishReel}>
              <label>MP4 / WebM · 50 MB
                <input className="file-input w-full" type="file" accept="video/mp4,video/webm" disabled={creating} onChange={e=>{setFile(e.target.files[0]||null);setVideoUrl('')}}/>
              </label>
              <label className="form-control gap-2">
                <span className="label-text font-medium">To‘g‘ridan-to‘g‘ri MP4 havolasi</span>
                <input className="input input-bordered w-full" type="url" placeholder="https://example.com/video.mp4" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} disabled={!!file} required={!file} />
              </label>
              {(file || isMp4Url(videoUrl.trim())) && <div className="relative">
                <video style={{filter:effect}} className="max-h-72 w-full rounded-xl bg-black" src={file?preview:videoUrl.trim()} controls playsInline muted/>
                <span className="absolute inset-x-10 top-[16%] text-center font-bold text-white wrap-anywhere drop-shadow-lg">{overlay}</span>
              </div>}
              <div className="flex gap-2">
                <select aria-label="Filtr" className="select w-32" value={effect} onChange={e=>setEffect(e.target.value)}>
                  <option value="none">Original</option><option value="grayscale(1)">Mono</option>
                  <option value="sepia(.7)">Retro</option><option value="saturate(1.6)">Vivid</option>
                  <option value="contrast(1.3)">Drama</option>
                </select>
                <input className="input flex-1" placeholder="Video ustiga matn" maxLength={100} value={overlay} onChange={e=>setOverlay(e.target.value)}/>
              </div>
              <button className="btn btn-ghost btn-sm" type="button" disabled={creating} onClick={()=>{
                try {
                  localStorage.setItem(draftKey,JSON.stringify({caption,overlay,effect,videoUrl}))
                  toast.success(file?'Qoralama saqlandi. Faylni qayta tanlang':'Qoralama saqlandi')
                  closeCreateForm()
                } catch {setCreateError('Saqlanmadi')}
              }}>Qoralamani saqlash (faylsiz)</button>

              <label className="form-control gap-2">
                <span className="label-text font-medium">Izoh</span>
                <textarea className="textarea textarea-bordered min-h-20 w-full" maxLength={2000} value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Video uchun izoh yozing" />
              </label>

              {createError && <p className="text-sm text-error" role="alert">{createError}</p>}
              {creating && <p className="text-sm text-base-content/70" role="status">Video yuklanmoqda...</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button className="btn btn-ghost" type="button" disabled={creating} onClick={closeCreateForm}>Bekor qilish</button>
                <button className="btn btn-primary" type="submit" disabled={creating}>
                  {creating && <span className="loading loading-spinner loading-sm" />}
                  {creating ? 'Yuklanmoqda...' : 'Joylash'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default Reels
