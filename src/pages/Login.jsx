import {useState} from 'react'
import {Navigate,useLocation} from 'react-router-dom'
import {Mail,Lock,Eye,EyeOff,ShieldCheck,Zap,Crown} from 'lucide-react'
import {supabase} from '../utils/supabase'
import {useAuth} from '../utils/auth'
const titles={in:['Welcome back','Sign in'],up:['Create your account','Sign up'],reset:['Reset your password','Send reset link'],new:['Set a new password','Save password']}
export default function Login(){
  const {user,recovery,setRecovery}=useAuth(),back=useLocation().state?.from||'/'
  const [m,setM]=useState('in'),[email,setEmail]=useState(''),[pw,setPw]=useState(''),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState({})
  const mode=recovery?'new':m
  if(user&&!recovery)return <Navigate to={back} replace/>
  const submit=async e=>{e.preventDefault();setBusy(true);setMsg({})
    const redirect=location.origin+'/login',a=supabase.auth
    const {data,error}=mode==='in'?await a.signInWithPassword({email,password:pw}):mode==='up'?await a.signUp({email,password:pw,options:{emailRedirectTo:redirect}})
      :mode==='reset'?await a.resetPasswordForEmail(email,{redirectTo:redirect}):await a.updateUser({password:pw})
    setBusy(false)
    if(error)return setMsg({bad:/not confirmed/i.test(error.message)?'Please confirm your email address using the link we sent you.'
      :/invalid login/i.test(error.message)?'Incorrect email or password.'
      :/rate limit/i.test(error.message)?'Too many requests. Please try again later.':error.message})
    if(mode==='up'&&!data.session)setMsg({ok:'Check your email to confirm your account.'})
    if(mode==='reset')setMsg({ok:'If that account exists, a reset link has been sent.'})
    if(mode==='new')setRecovery(false)
  }
  const input=(Icon,props)=><label className="field flex! items-center gap-3 py-3! focus-within:ring-2 ring-indigo-500"><Icon size={18} className="text-slate-400"/><input required className="w-full bg-transparent outline-none" {...props}/>{props.name==='pw'&&<button type="button" aria-label="Show password" onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>}</label>
  return <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 shadow-2xl md:grid-cols-2 dark:border-slate-800">
    <aside className="hidden flex-col justify-center gap-6 bg-linear-to-br from-indigo-700 via-violet-700 to-slate-900 p-10 text-white md:flex">
      <h2 className="text-4xl font-extrabold">One account for every document job</h2>
      {[[Zap,'Free tools for everyday work'],[Crown,'Subscribe to unlock every tool'],[ShieldCheck,'Secure sign-in']].map(([I,t])=><p key={t} className="flex items-center gap-3"><I size={20}/>{t}</p>)}
    </aside>
    <form onSubmit={submit} className="space-y-4 bg-white p-8 md:p-12 dark:bg-slate-900">
      <h1 className="text-3xl font-extrabold">{titles[mode][0]}</h1>
      {mode!=='new'&&input(Mail,{type:'email',placeholder:'Email','aria-label':'Email',autoComplete:'email',value:email,onChange:e=>setEmail(e.target.value)})}
      {mode!=='reset'&&input(Lock,{name:'pw',type:show?'text':'password',placeholder:'Password (8+ characters)','aria-label':'Password',minLength:mode==='in'?undefined:8,value:pw,onChange:e=>setPw(e.target.value)})}
      <button className="btn w-full py-3!" disabled={busy}>{busy?'Please wait…':titles[mode][1]}</button>
      {msg.bad&&<p role="alert" className="text-sm text-red-600">{msg.bad}</p>}{msg.ok&&<p role="status" className="text-sm text-emerald-600">{msg.ok}</p>}
      {mode!=='new'&&<div className="flex justify-between text-sm text-indigo-600">
        <button type="button" onClick={()=>{setM(mode==='up'?'in':'up');setMsg({})}}>{mode==='up'?'I have an account':'Create account'}</button>
        <button type="button" onClick={()=>{setM(mode==='reset'?'in':'reset');setMsg({})}}>{mode==='reset'?'Back to sign in':'Forgot password?'}</button></div>}
    </form>
  </div>
}
