import {isFree} from '../utils/supabase'
import * as Icons from 'lucide-react'
import {useState} from 'react'
import {Link} from 'react-router-dom'
import {categories,tools} from '../data/tools'
export const Icon=({name,...p})=>{const C=Icons[name]||Icons.File;return <C size={20} aria-hidden {...p}/>}
export const colors={reader:'#4f46e5',image:'#db2777','to-pdf':'#ea580c','from-pdf':'#059669',edit:'#9333ea',organize:'#0284c7',security:'#e11d48',viewer:'#b45309'}
export const ToolCard=({t})=><Link to={`/tools/${t.id}`} style={{'--c':colors[t.cat||categories.find(c=>c.tools.some(x=>x.id===t.id)).id]}} className="flip">
  <span className="flip-in">
    <span className="face front"><span className="tile"><Icon name={t.icon}/></span><b>{t.name}</b>{!isFree(t.cat?t:tools.find(x=>x.id===t.id))&&<span className="flex items-center gap-1 text-xs font-semibold text-amber-600"><Icons.Crown size={14}/>Pro</span>}</span>
    <span className="face back"><b>{t.name}</b><span className="text-sm">{t.desc}</span><span className="go">Open tool</span></span>
  </span></Link>
export const Grid=({list})=><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map(t=><ToolCard key={t.id} t={t}/>)}</div>
export function UploadBox({onFiles,multiple,accept}){
  const [over,setOver]=useState(false)
  return <label onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)}
    onDrop={e=>{e.preventDefault();setOver(false);onFiles([...e.dataTransfer.files].slice(0,multiple?undefined:1))}}
    className={`box flex cursor-pointer flex-col items-center gap-3 border-2 border-dashed p-10 text-center transition focus-within:ring-2 ${over?'border-indigo-500! scale-[1.01]':''}`}>
    <Icons.FileUp size={36} className="text-indigo-600"/>Drag and drop {multiple?'files':'a file'} here
    <span className="btn">Browse files</span>
    <input type="file" className="sr-only" accept={accept} multiple={multiple} onChange={e=>{onFiles([...e.target.files]);e.target.value=''}}/>
  </label>
}
