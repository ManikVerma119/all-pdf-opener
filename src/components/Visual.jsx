import {apiFetch} from '../utils/supabase'
import {useEffect,useRef,useState} from 'react'
import {X} from 'lucide-react'
import {images} from './Preview'
export const boxTools=['crop-image','watermark-image','crop-pdf','highlight-pdf','add-text','add-comments','add-image','add-signature','sign-pdf']
export const gridTools=['delete-pages','extract-pages','split-pdf','duplicate-pages','reorder-pages','organize-pages']
export const sliders={'compress-image':['Quality',10,95,60],'resize-image':['Width (px)',50,4000,800],'rotate-image':['Degrees',-180,180,90],'blur-image':['Blur',1,50,6],'brighten-image':['Brightness %',10,300,120],'image-contrast':['Contrast %',10,300,130]}
const look=(id,v)=>({filter:{'grayscale-image':'grayscale(1)','invert-image':'invert(1)','blur-image':`blur(${v/3}px)`,'brighten-image':`brightness(${v}%)`,'image-contrast':`contrast(${v}%)`}[id],transform:id==='flip-image'?'scaleX(-1)':id==='rotate-image'?`rotate(${v}deg) scale(.7)`:undefined})

function usePages(file,isPdf){
  const [state,set]=useState({pages:[]})
  useEffect(()=>{let live=true,made=[];set({pages:[],loading:true});(async()=>{
    try{
      if(!isPdf)made=[URL.createObjectURL(file)]
      else{const body=new FormData();body.append('file',file)
        const r=await apiFetch('/api/pdf-to-png',{method:'POST',body})
        if(!r.ok)throw Error((await r.json().catch(()=>({}))).detail||'The service is temporarily unavailable.')
        made=await images(await r.blob(),200)}
      live&&set({pages:made})
    }catch(e){live&&set({pages:[],error:e.message})}
  })();return()=>{live=false;made.forEach(URL.revokeObjectURL)}},[file])
  return state
}

export default function Visual({id,file,boxes,setBoxes,value,setOrder,text,look:textStyle}){
  const isPdf=file.name.toLowerCase().endsWith('.pdf'),{pages,loading,error}=usePages(file,isPdf)
  const [page,setPage]=useState(0),[start,setStart]=useState(),[draft,setDraft]=useState(),[sel,setSel]=useState([]),[order,setO]=useState([]),drag=useRef()
  const sorting=/reorder|organize/.test(id)
  useEffect(()=>{setPage(0);setSel([]);setO(pages.map((_,i)=>i+1));setBoxes([]);setOrder(sorting?pages.map((_,i)=>i+1).join(','):'')},[pages])
  if(loading)return <p role="status">Opening file…</p>
  if(error)return <p role="alert" className="text-red-600">{error}</p>
  if(!pages.length)return null
  if(gridTools.includes(id)){
    const toggle=n=>{const s=sel.includes(n)?sel.filter(x=>x!==n):[...sel,n].sort((a,b)=>a-b);setSel(s);setOrder(s.join(','))}
    const move=n=>{const o=order.filter(x=>x!==drag.current);o.splice(order.indexOf(n),0,drag.current);setO(o);setOrder(o.join(','))}
    return <><p className="text-sm">{sorting?'Drag pages, or tap one page and then the spot to move it to.':'Click pages to select them.'}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{order.map(n=><button key={n} draggable={sorting} onDragStart={e=>{drag.current=n;e.dataTransfer.setData('text',n)}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(n)}} onClick={()=>{if(!sorting)return toggle(n);if(sel.length&&sel[0]!==n){drag.current=sel[0];move(n);setSel([])}else setSel(sel.length?[]:[n])}} aria-pressed={sel.includes(n)} className={`box lift cursor-pointer p-2 ${sel.includes(n)?'border-indigo-600! ring-4 ring-indigo-500':''}`}><img src={pages[n-1]} alt={`Page ${n}`} draggable={false}/><span className="text-sm">{n}</span></button>)}</div></>
  }
  const pt=e=>{const r=e.currentTarget.getBoundingClientRect(),c=v=>Math.min(1,Math.max(0,v));return[c((e.clientX-r.left)/r.width),c((e.clientY-r.top)/r.height)]}
  const rect=(a,b)=>({page,x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0]),h:Math.abs(a[1]-b[1])})
  const up=e=>{if(!start)return;const b=rect(start,pt(e));setStart();setDraft();if(b.w>.01&&b.h>.01)setBoxes(/crop/.test(id)?[b]:[...boxes,b])}
  const can=boxTools.includes(id),style=b=>({left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%'})
  return <div className="space-y-3 text-center">
    {can&&<p className="text-sm">Drag with the mouse on the page to mark the area.</p>}
    {pages.length>1&&<div className="flex items-center justify-center gap-3"><button className="btn" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>{page+1} / {pages.length}<button className="btn" disabled={page===pages.length-1} onClick={()=>setPage(page+1)}>Next</button></div>}
    <div className="box inline-block max-w-full overflow-hidden p-2">
      <div className={`relative select-none ${can?'cursor-crosshair touch-none':''}`} onPointerDown={e=>{if(can&&!e.target.closest('button')){e.currentTarget.setPointerCapture(e.pointerId);setStart(pt(e))}}} onPointerMove={e=>start&&setDraft(rect(start,pt(e)))} onPointerUp={up}>
        <img id="stage" src={pages[page]} alt="Your file" draggable={false} className="max-h-[70vh] max-w-full" style={look(id,value)}/>
        {[...boxes,draft].map((b,i)=>b&&b.page===page&&<div key={i} style={style(b)} className="[container-type:size] absolute border-2 border-indigo-600 bg-indigo-500/25">{text&&<span style={{...textStyle,fontSize:'70cqh'}} className="block overflow-hidden whitespace-nowrap leading-[100cqh]">{text}</span>}{b!==draft&&<button aria-label="Remove area" className="close absolute -top-3 -right-3 h-6! w-6! bg-rose-600 text-white" onClick={()=>setBoxes(boxes.filter(x=>x!==b))}><X size={14}/></button>}</div>)}
      </div>
    </div>
  </div>
}

export function SignPad({onDone}){
  const ref=useRef(),on=useRef(false)
  const at=e=>[e.nativeEvent.offsetX*ref.current.width/ref.current.clientWidth,e.nativeEvent.offsetY*ref.current.height/ref.current.clientHeight]
  return <div><p className="text-sm">Draw your signature here</p>
    <canvas ref={ref} width="600" height="200" className="box w-full max-w-xl touch-none bg-white!"
      onPointerDown={e=>{on.current=true;const c=ref.current.getContext('2d');c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(...at(e))}}
      onPointerMove={e=>{if(on.current){const c=ref.current.getContext('2d');c.lineTo(...at(e));c.stroke()}}}
      onPointerUp={()=>{on.current=false;ref.current.toBlob(b=>onDone(new File([b],'sign.png',{type:'image/png'})))}}/>
    <button className="btn ml-2" onClick={()=>{ref.current.getContext('2d').clearRect(0,0,600,200);onDone(undefined)}}>Clear</button></div>
}
