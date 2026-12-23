import {useAuth} from '../utils/auth'
import Pricing from '../components/Pricing'
import {useState} from 'react'
import {useNavigate,Link} from 'react-router-dom'
import {ShieldCheck,Zap,MonitorSmartphone} from 'lucide-react'
import {categories,tools} from '../data/tools'
import {Grid,UploadBox} from '../components/ui'
const popular=['merge-pdf','jpg-to-pdf','split-pdf','compress-pdf','pdf-to-word','pdf-to-jpg','protect-pdf','pdf-reader']
const why=[[ShieldCheck,'Private by design','Many tools run in your browser. Server tools delete temporary files after each job.'],[Zap,'Free tools','Everyday tools work without an account. Pro tools need a subscription.'],[MonitorSmartphone,'Any screen','Layouts adapt to desktop, tablet and phone.']]
const steps=[['Choose a tool','Search or browse by category.'],['Add your file','Drag it in or browse.'],['Download','Save the finished file.']]
const faq=[['Are my files uploaded?','Many tools work entirely in your browser. Others process your file on our secure server and delete it afterwards.'],['Which files are supported?','PDF, Word, Excel, PowerPoint, images and common text formats.'],['Will the layout stay exactly the same?','Complex documents may change slightly when converted.']]
const H=({children,sub})=><div className="mb-8 text-center"><h2 className="text-3xl font-extrabold md:text-4xl">{children}</h2>{sub&&<p className="mt-2 text-slate-500">{sub}</p>}</div>
export default function Home(){
  const {loading,user,pro}=useAuth(),[q,setQ]=useState(''),[cat,setCat]=useState(''),go=useNavigate()
  const byId=id=>tools.find(t=>t.id===id)
  const recent=JSON.parse(localStorage.recent||'[]').map(byId).filter(Boolean)
  const found=tools.filter(t=>(!cat||t.cat===cat)&&(t.name+' '+categories.find(c=>c.id===t.cat).title).toLowerCase().includes(q.toLowerCase()))
  return <div className="space-y-24">
    <section className="hero text-center">
      <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight md:text-6xl">Everything You Need to Work With PDFs</h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600 dark:text-slate-300">Read, convert, edit, organize and manage your documents with one powerful platform.</p>
      <div className="mx-auto mt-8 w-full max-w-3xl"><UploadBox accept=".pdf" onFiles={f=>f[0]&&go('/reader',{state:{file:f[0]}})}/></div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{['merge-pdf','compress-pdf','pdf-to-word','jpg-to-pdf'].map(id=><Link key={id} to={`/tools/${id}`} className="chip">{byId(id).name}</Link>)}<a href="#all" className="chip">All {tools.length} tools</a></div>
    </section>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[[tools.length,'Tools in one place'],[categories.length,'Categories'],['50 MB','Maximum file size'],['₹10','Pro starts from']].map(([n,t])=><div key={t} className="box lift p-6 text-center"><p className="bg-linear-to-r from-blue-600 to-violet-600 bg-clip-text text-4xl font-extrabold text-transparent">{n}</p><p className="mt-1 text-slate-500">{t}</p></div>)}</div>
    {!loading&&!pro&&<Pricing label="Get" onPick={()=>go(user?'/account':'/login',{state:{from:'/account'}})}/>}
    <section id="all"><H>Find a tool</H>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row">
        <input className="field" aria-label="Search tools" placeholder="Search tools or categories" value={q} onChange={e=>setQ(e.target.value)}/>
        <select className="field sm:w-60!" aria-label="Category" value={cat} onChange={e=>setCat(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
      {(q||cat)&&(found.length?<Grid list={found}/>:<p>No tool found. Try another word.</p>)}
    </section>
    <section><H sub="The jobs people reach for first.">Popular PDF tools</H><Grid list={popular.map(byId)}/></section>
    {recent.length>0&&<section><H>Recently used</H><Grid list={recent}/></section>}
    {categories.map(c=><section key={c.id} id={c.id}><H sub={c.desc}>{c.title}</H><Grid list={c.tools}/></section>)}
    <section><H>Why All PDF Opener</H><div className="grid gap-4 md:grid-cols-3">{why.map(([I,a,b])=><div key={a} className="box lift p-6"><I className="text-indigo-600" size={28}/><b className="mt-4 block text-lg">{a}</b><p className="mt-1 text-slate-500">{b}</p></div>)}</div></section>
    <section><H>How it works</H><ol className="grid gap-4 md:grid-cols-3">{steps.map(([a,b],i)=><li key={a} className="box lift p-6"><span className="text-4xl font-extrabold text-indigo-600">{i+1}</span><b className="mt-2 block text-lg">{a}</b><p className="text-slate-500">{b}</p></li>)}</ol></section>
    <section className="mx-auto max-w-3xl"><H>Questions</H>{faq.map(([a,b])=><details key={a} className="box mb-3 p-5"><summary className="cursor-pointer font-medium">{a}</summary><p className="mt-2 text-slate-500">{b}</p></details>)}</section>
    <section className="hero text-center"><h2 className="text-3xl font-extrabold">Your next PDF job starts here</h2><a href="#all" className="btn mt-6">Choose a tool</a></section>
  </div>
}
