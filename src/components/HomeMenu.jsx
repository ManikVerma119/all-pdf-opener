import {useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {ChevronDown,ChevronRight,Home} from 'lucide-react'
import {categories} from '../data/tools'
import {Icon,colors} from './ui'
const groups={reader:['PDF Viewer','BookOpen'],image:['Image Tools','Images'],edit:['Edit PDF','FilePenLine'],'to-pdf':['Convert to PDF','FileUp'],'from-pdf':['Convert from PDF','FileDown'],organize:['Organize PDF','LayoutGrid'],security:['PDF Security','Lock'],viewer:['Document Viewer','Eye']}
export default function HomeMenu(){
  const [open,setOpen]=useState(false),[active,setActive]=useState(''),ref=useRef(),{key}=useLocation()
  const close=()=>{setOpen(false);setActive('')}
  useEffect(close,[key])
  useEffect(()=>{const out=e=>!ref.current.contains(e.target)&&close(),esc=e=>e.key==='Escape'&&close()
    addEventListener('pointerdown',out);addEventListener('keydown',esc);return()=>{removeEventListener('pointerdown',out);removeEventListener('keydown',esc)}},[])
  return <div ref={ref} className="relative mr-2">
    <button className="btn" aria-expanded={open} onClick={()=>open?close():setOpen(true)}><Home size={18}/>Home<ChevronDown size={16} className={`transition ${open?'rotate-180':''}`}/></button>
    {open&&<ul className="panel">
      <li><Link to="/" onClick={close} className="row"><Icon name="House" size={18}/>Home page</Link></li>
      {Object.entries(groups).map(([id,[name,icon]])=>{const c=categories.find(x=>x.id===id),on=active===id
        return <li key={id} style={{'--c':colors[id]}} onPointerEnter={e=>e.pointerType==='mouse'&&setActive(id)}>
          <button className={`row ${on?'on':''}`} aria-expanded={on} onClick={()=>setActive(id)} onFocus={e=>e.target.matches(':focus-visible')&&setActive(id)}><Icon name={icon} size={18}/>{name}<ChevronRight size={16} className="ml-auto"/></button>
          {on&&<div className="fly">{c.tools.map(t=><Link key={t.id} to={`/tools/${t.id}`} onClick={close} className="row"><Icon name={t.icon} size={16}/>{t.name}</Link>)}</div>}
        </li>})}
    </ul>}
  </div>
}
