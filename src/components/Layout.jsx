import Bell from './Bell'
import {useAuth} from '../utils/auth'
import HomeMenu from './HomeMenu'
import {useEffect,useState} from 'react'
import {Link,Outlet,useLocation,useNavigate} from 'react-router-dom'
import {Moon,Sun,Search} from 'lucide-react'
export default function Layout(){
  const {user,admin,owner,pro,recovery}=useAuth(),goto=useNavigate()
  useEffect(()=>{if(recovery)goto('/login')},[recovery])
  const [dark,setDark]=useState(()=>localStorage.theme==='dark')
  const {pathname,hash}=useLocation()
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.theme=dark?'dark':'light'},[dark])
  useEffect(()=>{hash?document.querySelector(hash)?.scrollIntoView():scrollTo(0,0)},[pathname,hash])
  return <>
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-[90rem] items-center gap-4 px-5 py-3">
        <Link to="/" className="brand"><img src="/logo.svg" alt="All PDF Opener" width="40" height="40"/><span className="hidden leading-none sm:block"><b className="block text-lg font-extrabold tracking-tight">All PDF <span className="bg-linear-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">Opener</span></b><small className="text-[10px] font-semibold tracking-wide text-slate-500">READ · CONVERT · EDIT</small></span></Link>
        <HomeMenu/>
        <nav className="mr-auto hidden items-center gap-1 lg:flex">{[['/reader','PDF Reader'],['/tools/merge-pdf','Merge'],['/tools/compress-pdf','Compress'],['/#image','Image Tools'],['/account','Pricing']].map(([to,t])=><Link key={t} to={to} className="navlink">{t}</Link>)}</nav>
        <Link to="/#all" aria-label="Search tools" className=""><Search size={20}/></Link>
        <button aria-label="Toggle theme" onClick={()=>setDark(!dark)}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button>
        <Bell/>
        <Link to={user?'/account':'/login'} className={`btn ${owner||(pro&&!admin)?'pro-btn':''}`}>{user?(owner?'Owner':admin?'Admin':pro?'PRO':'Account'):'Login'}</Link>
      </div>
    </header>
    <main className="mx-auto max-w-[90rem] px-5 py-8"><Outlet/></main>
    <footer className="border-t border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800">© 2026 ALL PDF OPENER. All rights reserved.</footer>
  </>
}
