import {useState,useRef,useEffect} from 'react'
import {PiPlayFill,PiHeartFill} from 'react-icons/pi'
import {API_URL} from '../config'

export default function ReelPlayer({reel,soundOn,onLike,onView}) {
  const ref=useRef(null), tap=useRef(0), seen=useRef(reel.viewed)
  const [paused,pause]=useState(true), [heart,show]=useState(false)
  const [progress,seek]=useState(0), [failed,fail]=useState(false)
  useEffect(()=>()=>clearTimeout(tap.current),[])
  function click(){
    const v=ref.current
    if(tap.current){
      clearTimeout(tap.current)
      tap.current=0
      if(!reel.liked) onLike()
      show(true)
      setTimeout(()=>show(false),600)
    } else tap.current=setTimeout(()=>{
      tap.current=0
      if(v.paused) v.play().catch(()=>{})
      else v.pause()
    },250)
  }
  return <>
    <video style={{filter:reel.effect}} ref={ref} className="absolute inset-0 size-full bg-black object-contain"
      src={reel.video.startsWith('/reel-media/')?API_URL+reel.video:reel.video}
      muted={!soundOn} loop playsInline preload="none" onClick={click}
      onPlaying={()=>{pause(false); fail(false)}} onPause={()=>pause(true)} onError={()=>fail(true)}
      onTimeUpdate={({currentTarget:v})=>{
        if(!Number.isFinite(v.duration)||!v.duration)return
        seek(v.currentTime/v.duration)
        if(!seen.current&&!v.paused&&v.currentTime>=Math.min(2,v.duration/2)){
          seen.current=true
          onView()
        }
      }}/>
    <div className="absolute inset-0 pointer-events-none grid place-items-center text-white">
      {heart?<PiHeartFill className="text-8xl text-rose-500 animate-bounce"/>:
        failed?<button className="btn pointer-events-auto" onClick={()=>{ref.current.load();ref.current.play().catch(()=>{})}}>Qayta urinish</button>:
        paused&&<PiPlayFill className="rounded-full bg-black/40 p-4 text-6xl"/>}
    </div>
    {reel.overlay && <div className="pointer-events-none absolute inset-x-12 top-[16%] text-center text-xl font-bold wrap-anywhere text-white drop-shadow-lg"><span className="rounded bg-black/50 px-2">{reel.overlay}</span></div>}
    <input type="range" aria-label="Video vaqti" min="0" max="1" step="0.001" value={progress}
      className="absolute bottom-0 z-20 h-3 w-full accent-rose-500"
      onChange={e=>{const v=ref.current;if(Number.isFinite(v.duration))v.currentTime=v.duration*Number(e.target.value)}}/>
  </>
}

export function ShareReel({id,token,close}){
  const [query,setQuery]=useState(''), [users,setUsers]=useState([]), [status,setStatus]=useState('')
  const url=location.origin+'/reels?reel='+id
  useEffect(()=>{
    const c=new AbortController()
    const timer=setTimeout(async()=>{
      try{
        const res=await fetch(API_URL+'/users/search?q='+encodeURIComponent(query),{
          headers:{Authorization:'Bearer '+token},signal:c.signal})
        if(!res.ok)throw Error()
        setUsers((await res.json()).users)
      }catch{if(!c.signal.aborted)setStatus('Qidirishda xato')}
    },300)
    return ()=>{clearTimeout(timer);c.abort()}
  },[query,token])
  async function send(u){
    try{
      const res=await fetch(API_URL+'/messages/'+u._id,{method:'POST',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({text:url})})
      if(!res.ok)throw Error()
      setStatus('@'+u.username+' ga yuborildi')
    }catch{setStatus('Yuborilmadi')}
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
    <section role="dialog" aria-label="Ulashish" className="max-h-[80dvh] w-full max-w-sm space-y-3 overflow-auto rounded-3xl bg-base-100 p-5">
      <button className="btn btn-sm float-right" onClick={close}>Yopish</button>
      <h2 className="text-xl font-bold">Ulashish</h2>
      <input className="input w-full" readOnly value={url} onFocus={e=>e.target.select()}/>
      <button className="btn w-full" onClick={async()=>{try{await navigator.clipboard.writeText(url);setStatus('Nusxalandi')}catch{setStatus('Havolani belgilang')}}}>Havolani nusxalash</button>
      <input className="input w-full" placeholder="Do‘stni qidirish" value={query} onChange={e=>setQuery(e.target.value)}/>
      <p role="status">{status}</p>
      {users.map(u=><button key={u._id} className="btn btn-ghost w-full justify-between" onClick={()=>send(u)}>@{u.username} <span>Yuborish</span></button>)}
    </section>
  </div>
}
