import {useEffect,useRef,useState} from 'react'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
// phones and tablets cannot show a full PDF inside an iframe, so draw the pages
export default function PdfView({src,page=1,className=''}){
  const box=useRef(),[state,setState]=useState('Loading…')
  useEffect(()=>{let live=true,task;box.current.replaceChildren();setState('Loading…');(async()=>{
    try{const lib=await import('pdfjs-dist/legacy/build/pdf.mjs');lib.GlobalWorkerOptions.workerSrc=worker
      task=lib.getDocument({url:src});const doc=await task.promise,max=Math.min(doc.numPages,50)
      for(let n=1;n<=max&&live;n++){const p=await doc.getPage(n),base=p.getViewport({scale:1}),vp=p.getViewport({scale:Math.min(2,1200/base.width)})
        const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;c.className='mx-auto mb-3 h-auto w-full max-w-3xl bg-white shadow'
        await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;if(!live)return;box.current.appendChild(c);setState(doc.numPages>50?'Showing the first 50 pages.':'')}
    }catch(e){live&&setState(e.name==='PasswordException'?'This PDF is password protected.':'This PDF could not be displayed.')}
  })();return()=>{live=false;task?.destroy()}},[src])
  useEffect(()=>{if(page>1)box.current.children[page-1]?.scrollIntoView({block:'nearest'})},[page])
  return <div className={`h-full w-full overflow-auto p-2 ${className}`}><div ref={box}/>{state&&<p role="status" className="p-4 text-center text-slate-700">{state}</p>}</div>
}
export const isTouch=()=>matchMedia('(pointer:coarse)').matches
