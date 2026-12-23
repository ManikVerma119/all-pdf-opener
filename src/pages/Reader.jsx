import PdfView,{isTouch} from '../components/PdfView'
import {X} from 'lucide-react'
import {useEffect,useRef,useState} from 'react'
import {useLocation} from 'react-router-dom'
import {UploadBox} from '../components/ui'
export default function Reader(){
  const [file,setFile]=useState(useLocation().state?.file),[url,setUrl]=useState(''),[page,setPage]=useState(1),[marks,setMarks]=useState([]),[dim,setDim]=useState(false),view=useRef()
  const isImg=file?.type.startsWith('image/'),isPdf=file?.name.toLowerCase().endsWith('.pdf')
  useEffect(()=>{if(!file)return
    const u=URL.createObjectURL(isImg||isPdf?file:new Blob([file],{type:'text/plain;charset=utf-8'}))
    setUrl(u);setPage(1);setMarks([]);return()=>URL.revokeObjectURL(u)},[file])
  const pick=f=>f[0]&&setFile(f[0])
  if(!file)return <UploadBox accept=".pdf,.txt,.csv,.md,.html,image/*" onFiles={pick}/>
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      <button className="close" aria-label="Close file" onClick={()=>{setFile(undefined);setUrl('')}}><X size={20}/></button>
      <label className="btn">Open file<input type="file" className="sr-only" onChange={e=>pick([...e.target.files])}/></label>
      {isPdf&&<><button className="btn" onClick={()=>setPage(Math.max(1,page-1))}>Previous</button>
        <input type="number" min="1" aria-label="Page" className="field w-20!" value={page} onChange={e=>setPage(+e.target.value||1)}/>
        <button className="btn" onClick={()=>setPage(page+1)}>Next</button>
        <button className="btn" onClick={()=>!marks.includes(page)&&setMarks([...marks,page])}>Bookmark</button></>}
      <button className="btn" onClick={()=>view.current.requestFullscreen?.()}>Fullscreen</button>
      <button className="btn" onClick={()=>setDim(!dim)}>Dark page</button>
      <a className="btn" href={url} download={file.name}>Download</a>
    </div>
    <p className="text-sm">{file.name} ({(file.size/1024).toFixed(1)} KB) {marks.map(m=><button key={m} className="ml-2 underline" onClick={()=>setPage(m)}>Page {m}</button>)}</p>
    <div ref={view} className="box h-[75vh] overflow-auto bg-white">
      {url&&(isImg?<img src={url} alt={file.name} className="mx-auto max-w-full"/>:(isPdf&&isTouch()?<PdfView src={url} page={page} className={dim?'invert hue-rotate-180':''}/>:<iframe key={url+page} title={file.name} src={url+(isPdf?`#page=${page}`:'')} className={`h-full w-full ${dim?'invert hue-rotate-180':''}`}/>))}
    </div>
    <p className="text-sm text-slate-500">Zoom, search, thumbnails and print are in your browser's PDF toolbar (Chrome/Edge desktop).</p>
  </div>
}
