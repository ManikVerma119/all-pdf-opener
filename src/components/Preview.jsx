import PdfView,{isTouch} from './PdfView'
import {apiFetch} from '../utils/supabase'
import {useEffect,useState} from 'react'
import {X,Download} from 'lucide-react'
const viewer={docx:'word-viewer',xlsx:'excel-viewer',pptx:'powerpoint-viewer'}
// reads our server's uncompressed image ZIP
export async function images(blob,max=20){
  const buf=await blob.arrayBuffer(),v=new DataView(buf),out=[]
  for(let i=0;i+30<buf.byteLength&&v.getUint32(i,true)===0x04034b50&&out.length<max;){
    const size=v.getUint32(i+18,true),start=i+30+v.getUint16(i+26,true)+v.getUint16(i+28,true)
    out.push(URL.createObjectURL(new Blob([buf.slice(start,start+size)])));i=start+size
  }
  return out
}
export default function Preview({url,name,onClose}){
  const [view,setView]=useState(null),ext=name.split('.').pop()
  useEffect(()=>{let live=true,made=[];(async()=>{
    try{
      const blob=await(await fetch(url)).blob()
      if(ext==='pdf')return setView({pdf:url})
      if(['txt','csv','html'].includes(ext))return setView({text:(await blob.text()).slice(0,20000)})
      if(['jpg','png','webp'].includes(ext))return setView({imgs:[url]})
      if(ext==='zip'){made=await images(blob);return live&&setView({imgs:made})}
      const body=new FormData();body.append('file',blob,name)
      const r=await apiFetch('/api/'+viewer[ext],{method:'POST',body});if(!r.ok)throw Error()
      made=[URL.createObjectURL(new Blob([await r.blob()],{type:'application/pdf'}))];live&&setView({pdf:made[0]})
    }catch{live&&setView({none:true})}
  })();return()=>{live=false;made.forEach(URL.revokeObjectURL)}},[url])
  return <div className="box overflow-hidden shadow-xl">
    <div className="flex items-center gap-3 border-b border-slate-200 p-3 dark:border-slate-800">
      <b className="min-w-0 flex-1 truncate">Preview: {name}</b>
      <a className="btn" href={url} download={name}><Download size={18}/>Download</a>
      <button onClick={onClose} aria-label="Close preview" className="close"><X size={20}/></button>
    </div>
    <div className="h-[65vh] overflow-auto bg-slate-100 dark:bg-slate-950">
      {!view&&<p role="status" className="p-6">Loading preview…</p>}
      {view?.pdf&&(isTouch()?<PdfView src={view.pdf}/>:<iframe title="Preview" src={view.pdf} className="h-full w-full"/>)}
      {view?.text!==undefined&&<pre className="whitespace-pre-wrap p-4 text-sm">{view.text}</pre>}
      {view?.imgs&&<div className="space-y-4 p-4">{view.imgs.map((s,i)=><img key={s} src={s} alt={`Page ${i+1}`} className="mx-auto max-w-full shadow"/>)}</div>}
      {view?.none&&<p className="p-6">Preview is not available for this file. You can still download it.</p>}
    </div>
  </div>
}
