import Checkout from '../components/Checkout'
import {useEffect,useState} from 'react'
import {Navigate} from 'react-router-dom'
import {Users,Crown,UserRound,ShieldCheck,LogOut,Search,Timer,CalendarDays,CalendarCheck,Ban,ShieldPlus,ShieldMinus,Trash2,Check,Lock} from 'lucide-react'
import {supabase,PLANS} from '../utils/supabase'
import {useAuth} from '../utils/auth'
import Pricing from '../components/Pricing'
const isPro=u=>new Date(u.pro_until)>new Date()
const Badge=({u})=>{const [t,c]=u.role==='owner'?['Owner','bg-amber-100 text-amber-800']:u.role==='admin'?['Admin','bg-indigo-100 text-indigo-800']:isPro(u)?['Premium','bg-emerald-100 text-emerald-800']:['Free','bg-slate-100 text-slate-700'];return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${c}`}>{t}</span>}
const Act=({tip,icon:I,tone,...p})=><button aria-label={tip} data-tip={tip} className={`act ${tone}`} {...p}><I size={17}/></button>
const planIcons=[Timer,CalendarDays,CalendarCheck]
export default function Account(){
  const {loading,user,profile,admin,owner,pro,error,refresh}=useAuth()
  const [plan,setPlan]=useState(''),[users,setUsers]=useState([]),[msg,setMsg]=useState(''),[del,setDel]=useState(),[q,setQ]=useState(''),[tab,setTab]=useState('All')
  const list=async()=>{const {data}=await supabase.from('profiles').select('*').order('email').limit(200);setUsers(data||[])}
  useEffect(()=>{if(admin)list()},[admin])
  useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3000);return()=>clearTimeout(t)},[msg])
  if(loading)return <p>Loading…</p>
  if(!user)return <Navigate to="/login" state={{from:'/account'}}/>
  const call=async(fn,args)=>{const {error}=await supabase.rpc(fn,args);setMsg(error?error.message:'Saved successfully');setDel();refresh();if(admin)list()}
  const stats=[[Users,'Total users',users.length],[Crown,'Pro members',users.filter(u=>u.role==='user'&&isPro(u)).length],[UserRound,'Free users',users.filter(u=>u.role==='user'&&!isPro(u)).length],[ShieldCheck,'Admins',users.filter(u=>u.role!=='user').length]]
  const shown=users.filter(u=>u.email?.toLowerCase().includes(q.toLowerCase())&&(tab==='All'||(tab==='Pro'?isPro(u):u.role!=='user')))
  return <div className="space-y-8">
    <header className="flex flex-wrap items-center gap-5 rounded-3xl bg-linear-to-r from-indigo-600 to-violet-700 p-7 text-white shadow-xl">
      <span className={`relative grid h-16 w-16 place-items-center rounded-2xl text-3xl font-extrabold uppercase bg-white/15`}>{user.email[0]}</span>
      <div className="mr-auto min-w-0"><h1 className="truncate text-2xl font-extrabold">{user.email}</h1>{pro&&!admin&&<span className="my-1 inline-flex items-center gap-1 rounded-full bg-linear-to-r from-amber-300 to-amber-500 px-3 py-1 text-xs font-extrabold text-amber-950">PREMIUM · {Math.ceil((new Date(profile.pro_until)-Date.now())/864e5)} days left</span>}<p className="text-indigo-100">{owner?'Owner · full control':admin?'Admin · all tools free':pro?`Pro until ${new Date(profile.pro_until).toLocaleDateString()}`:'Free plan'}</p></div>
      <button className="btn bg-white! text-indigo-700!" onClick={()=>supabase.auth.signOut()}><LogOut size={18}/>Sign out</button>
    </header>
    {(error||!profile)&&<p role="alert" className="text-red-600">We could not load your account. Please refresh the page or try again later.</p>}
    {!admin&&!pro&&<>
      <Pricing plan={plan} onPick={setPlan}/>
        {plan&&<Checkout plan={plan} email={user.email} onClose={()=>setPlan('')} onPaid={()=>{setPlan('');setMsg('Payment successful. Pro is active!');refresh()}}/>}
    </>}
    {admin&&<>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{stats.map(([I,t,n])=><div key={t} className="box lift p-5"><I className="text-indigo-600"/><p className="mt-3 text-3xl font-extrabold">{n}</p><p className="text-sm text-slate-500">{t}</p></div>)}</div>
      <section className="box overflow-hidden shadow-lg">
        <div className="flex flex-wrap items-center gap-3 p-5"><h2 className="mr-auto text-xl font-extrabold">User management</h2>
          {['All','Pro','Staff'].map(t=><button key={t} className={`chip cursor-pointer ${tab===t?'bg-indigo-600 text-white':''}`} onClick={()=>setTab(t)}>{t}</button>)}
          <label className="field flex! w-full! items-center gap-2 sm:w-64!"><Search size={16}/><input aria-label="Search users" placeholder="Search email" className="w-full bg-transparent outline-none" value={q} onChange={e=>setQ(e.target.value)}/></label></div>
        <ul className="border-t border-slate-100 dark:border-slate-800">
          {shown.map(u=><li key={u.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4 transition hover:bg-indigo-50/60 dark:border-slate-800 dark:hover:bg-slate-800/60">
            <span className={`relative grid h-11 w-11 flex-none place-items-center rounded-full font-bold uppercase bg-linear-to-br from-indigo-500 to-violet-600 text-white`}>{u.email?.[0]}</span>
            <div className="mr-auto min-w-0"><p className="truncate font-semibold">{u.email}</p><p className="text-xs text-slate-500">{u.role!=='user'?'All tools unlocked':isPro(u)?`Pro till ${new Date(u.pro_until).toLocaleDateString()}`:'Free plan'}</p></div>
            <Badge u={u}/>
            <div className="flex justify-end gap-2 sm:w-72">
              {u.role!=='owner'&&(owner||u.role==='user')&&<>{Object.values(PLANS).map((p,i)=><Act key={p.days} tip={`Gift ${p.name}`} icon={planIcons[i]} tone="text-emerald-600" onClick={()=>call('set_pro',{uid:u.id,days:p.days})}/>)}<Act tip="Remove Pro" icon={Ban} tone="text-amber-600" onClick={()=>call('set_pro',{uid:u.id,days:0})}/></>}
              {owner&&u.role!=='owner'&&<><Act tip={u.role==='admin'?'Remove admin':'Make admin'} icon={u.role==='admin'?ShieldMinus:ShieldPlus} tone="text-indigo-600" onClick={()=>call('set_admin',{uid:u.id,make:u.role!=='admin'})}/><Act tip={del===u.id?'Click to confirm':'Delete user'} icon={del===u.id?Check:Trash2} tone="text-rose-600" onClick={()=>del===u.id?call('delete_user',{uid:u.id}):setDel(u.id)}/></>}
              {u.role==='owner'&&<span className="flex items-center gap-1 text-sm text-slate-400"><Lock size={15}/>Protected</span>}
            </div></li>)}
          {!shown.length&&<li className="p-8 text-center text-slate-500">No users found.</li>}
        </ul>
      </section></>}
    {msg&&<p role="status" className="fixed right-5 bottom-5 z-40 rounded-xl bg-slate-900 px-5 py-3 text-white shadow-2xl">{msg}</p>}
  </div>
}
