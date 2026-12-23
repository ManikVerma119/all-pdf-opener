import {useEffect,useState} from 'react'
import {Bell as BellIcon,X,Send} from 'lucide-react'
import {supabase} from '../utils/supabase'
import {useAuth} from '../utils/auth'
export default function Bell(){
  const {user,admin,pro,profile,refresh}=useAuth(),[items,setItems]=useState([]),[open,setOpen]=useState(false),[text,setText]=useState(''),[err,setErr]=useState(''),[seen,setSeen]=useState('')
  const key='seen-'+user?.id
  const load=async()=>{const {data,error}=await supabase.from('notifications').select('*').order('created_at',{ascending:false}).limit(20);setErr(error?'Notifications are unavailable right now.':'');setItems(Array.isArray(data)?data:[])}
  useEffect(()=>{if(!user)return;setSeen(localStorage.getItem(key)||'');load();const t=setInterval(load,30000);return()=>clearInterval(t)},[user?.id])
  const newest=items[0]?.created_at||''
  useEffect(()=>{if(newest)refresh()},[newest])
  if(!user)return null
  const unread=items.filter(n=>n.created_at>seen).length
  const left=pro&&!admin?Math.ceil((new Date(profile.pro_until)-Date.now())/864e5):null
  const toggle=()=>{if(!open&&newest){setTimeout(()=>{localStorage.setItem(key,newest);setSeen(newest)},2000)}setOpen(!open)}
  const send=async e=>{e.preventDefault();const {error}=await supabase.rpc('announce',{message:text.trim()});if(error)return setErr(error.message);setText('');load()}
  return <div className="relative">
    <button aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={toggle} className="relative cursor-pointer p-1 transition hover:scale-110"><BellIcon size={21}/>{unread>0&&<span className="absolute -top-1 -right-1 grid h-4 min-w-4 animate-pulse place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unread}</span>}</button>
    {open&&<div className="panel left-auto! right-0 w-80! max-sm:right-3!">
      <div className="flex items-center justify-between px-2 pb-2"><b>Notifications</b><button className="close" aria-label="Close notifications" onClick={()=>setOpen(false)}><X size={16}/></button></div>
      <div className="max-h-80 overflow-auto">
        {left!==null&&left<=3&&<p className="mb-1 rounded-xl bg-amber-100 p-3 text-sm text-amber-900">Your Pro ends in {left} day{left===1?'':'s'}. Renew from your account.</p>}
        {items.map(n=><div key={n.id} className={`mb-1 rounded-xl p-3 text-sm ${n.created_at>seen?'bg-indigo-50 dark:bg-indigo-950':''}`}><b>{n.title}</b><p className="text-slate-600 dark:text-slate-300">{n.body}</p><p className="text-xs text-slate-400">{new Date(n.created_at).toLocaleString()}</p></div>)}
        {!items.length&&!err&&<p className="p-4 text-center text-sm text-slate-500">No notifications yet.</p>}
        {err&&<p role="alert" className="p-3 text-sm text-red-600">{err}</p>}
      </div>
      {admin&&<form onSubmit={send} className="flex gap-2 pt-2"><input className="field text-sm" aria-label="Announcement" placeholder="Message to all users" value={text} onChange={e=>setText(e.target.value)}/><button className="btn" aria-label="Send" disabled={!text.trim()}><Send size={16}/></button></form>}
    </div>}
  </div>
}
