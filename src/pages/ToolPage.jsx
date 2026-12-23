import {Crown} from 'lucide-react'
import {useAuth} from '../utils/auth'
import {apiFetch,isFree} from '../utils/supabase'
import {fonts,textTools} from '../utils/style'
import Visual,{boxTools,gridTools,sliders,SignPad} from '../components/Visual'
import {runImage} from '../utils/image'
import {X} from 'lucide-react'
import Preview from '../components/Preview'
import {useEffect,useState} from 'react'
import {Link,Navigate,useParams} from 'react-router-dom'
import {tools,isLocal,isReader} from '../data/tools'
import {Grid,Icon,UploadBox} from '../components/ui'
import Reader from './Reader'
import {run,applyBoxes} from '../utils/pdf'
const office={word:'.docx,.doc',excel:'.xlsx,.xls',powerpoint:'.pptx,.ppt'}
const types={'webp-to-pdf':'.webp','html-to-pdf':'.html,.htm','csv-to-pdf':'.csv','epub-reader':'.epub'}
const fields={'edit-pdf':['Text to find','Replace with'],'add-text':['Page number','Text (English)'],'add-comments':['Page number','Comment'],
'add-image':['Page number'],'add-signature':['Page number'],'sign-pdf':['Page number'],'highlight-pdf':['Text to highlight'],'crop-pdf':['Margin in points, e.g. 36'],
'organize-pages':['Page order, e.g. 3,1,2'],'protect-pdf':['New password'],'unlock-pdf':['Current password'],'pdf-permissions':['Owner password'],'password-management':['Current password','New password']}
Object.assign(fields,{'watermark-image':['Watermark text']})
for(const k of ['add-text','add-comments'])fields[k]=['Text (English)']
for(const k of ['add-image','add-signature','sign-pdf','highlight-pdf','crop-pdf','organize-pages'])delete fields[k]
const needsImage=['add-image','add-signature','sign-pdf']
const pageTools=['split-pdf','extract-pages','reorder-pages','delete-pages','duplicate-pages']
export default function ToolPage(){
  const {id}=useParams(),t=tools.find(x=>x.id===id)
  useEffect(()=>{if(t)localStorage.recent=JSON.stringify([id,...JSON.parse(localStorage.recent||'[]').filter(x=>x!==id)].slice(0,4))},[id])
  const {loading,user,pro}=useAuth()
  if(t&&!isFree(t)&&!pro)return loading?<p>Loading…</p>:<div className="box mx-auto max-w-lg space-y-4 p-10 text-center"><Crown size={44} className="mx-auto text-amber-500"/><h1 className="text-3xl font-extrabold">{t.name} is a Pro tool</h1><p className="text-slate-500">Subscribe to use every tool.</p><Link className="btn" to={user?'/account':'/login'} state={{from:'/account'}}>{user?'Get Pro':'Sign in to continue'}</Link></div>
  return t?<Tool key={id} t={t}/>:<Navigate to="/"/>
}
function Tool({t}){
  const [files,setFiles]=useState([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[url,setUrl]=useState(''),[b,setB]=useState(''),[extra,setExtra]=useState(),[name,setName]=useState('')
  const [style,setStyle]=useState({color:'#4f46e5',font:'Sans',bold:false}),change=v=>{setStyle({...style,...v});setUrl('')}
  const local=isLocal(t),[boxes,setBoxes]=useState([])
  const visual=t.cat==='image'||boxTools.includes(t.id)||gridTools.includes(t.id),slide=sliders[t.id]
  const img=/^(jpg|jpeg|png)-/.test(t.id),multi=img||t.id==='merge-pdf'
  const accept=t.cat==='image'?'.jpg,.jpeg,.png,.webp':img?(t.id[0]==='p'?'.png':'.jpg,.jpeg'):t.id==='txt-to-pdf'?'.txt':types[t.id]||office[t.id.split('-')[0]]||'.pdf'
  const pick=list=>{setErr('');setUrl('');const ok=list.filter(f=>accept.split(',').some(x=>f.name.toLowerCase().endsWith(x))&&f.size<=50e6);if(ok.length<list.length)setErr(`Only ${accept} files up to 50 MB are allowed.`);setFiles(old=>multi?[...old,...ok]:ok)}
  const go=async()=>{setBusy(true);setErr('');try{
    if(t.cat==='image'){const o=await runImage(t.id,files[0],input,boxes,style);setUrl(URL.createObjectURL(o.blob));setName(`${t.id}.${o.ext}`)}
    else if(boxTools.includes(t.id)){if(!boxes.length)throw Error('Drag on the page to mark an area');setUrl(URL.createObjectURL(await applyBoxes(t.id,files[0],boxes,input,extra,style)));setName(t.id+'.pdf')}
    else if(local){setUrl(URL.createObjectURL(await run(t.id,files,input,style)));setName(t.id+'.pdf')}
    else{const body=new FormData();body.append('file',files[0]);body.append('a',input);body.append('b',b);if(extra)body.append('extra',extra);body.append('color',style.color);body.append('font',fonts[style.font][3])
      const r=await apiFetch('/api/'+t.id,{method:'POST',body})
      if(!r.ok)throw Error((await r.json().catch(()=>({}))).detail||'The service is temporarily unavailable. Please try again shortly.')
      const blob=await r.blob(),file=r.headers.get('content-disposition').split('"')[1]
      setUrl(URL.createObjectURL(file.endsWith('.pdf')?new Blob([blob],{type:'application/pdf'}):blob));setName(file)}
  }catch(e){setErr(e.message)}setBusy(false)}
  return <div className="space-y-6">
    <Link to="/" className="text-sm text-indigo-600">Back to all tools</Link>
    <div className="flex items-center gap-3"><Icon name={t.icon} size={32}/><div><h1 className="text-3xl font-extrabold">{t.name}</h1><p className="text-slate-500">{t.desc}</p></div></div>
    {isReader(t)?<Reader/>:<>
      <UploadBox multiple={multi} accept={accept} onFiles={pick}/>
      {files.map((f,i)=><div key={i} className="box flex items-center justify-between gap-3 p-3 text-sm"><span className="min-w-0 truncate">{f.name} ({(f.size/1024).toFixed(1)} KB)</span><button className="close" aria-label={`Remove ${f.name}`} onClick={()=>{setFiles(files.filter((_,j)=>j!==i));setUrl('');setErr('')}}><X size={18}/></button></div>)}
      {t.id==='add-watermark'&&<input className="field" aria-label="Watermark text" placeholder="Watermark text (English)" value={input} onChange={e=>{setInput(e.target.value);setUrl('')}}/>}
      {textTools.includes(t.id)&&<div className="box flex flex-wrap items-center gap-4 p-3">
        <label className="flex items-center gap-2">Colour<input type="color" value={style.color} onChange={e=>change({color:e.target.value})} className="h-9 w-12 cursor-pointer"/></label>
        {['#000000','#e11d48','#4f46e5','#059669','#ea580c','#ffffff'].map(c=><button key={c} aria-label={`Colour ${c}`} aria-pressed={style.color===c} onClick={()=>change({color:c})} style={{background:c}} className="h-7 w-7 cursor-pointer rounded-full border border-slate-300 transition hover:scale-125 aria-pressed:ring-2 aria-pressed:ring-indigo-500 aria-pressed:ring-offset-2"/>)}
        <label className="flex items-center gap-2">Font<select className="field w-32!" value={style.font} onChange={e=>change({font:e.target.value})}>{Object.keys(fonts).map(f=><option key={f}>{f}</option>)}</select></label>
        {t.id!=='edit-pdf'&&<label className="flex items-center gap-2"><input type="checkbox" checked={style.bold} onChange={e=>change({bold:e.target.checked})}/>Bold</label>}
      </div>}
      {visual&&files[0]&&<Visual text={textTools.includes(t.id)?input||(t.id==='watermark-image'?'SAMPLE':''):''} look={{color:style.color,fontFamily:fonts[style.font][2],fontWeight:style.bold?700:400}} key={files[0].name+files[0].lastModified} id={t.id} file={files[0]} boxes={boxes} value={input||slide?.[3]} setBoxes={v=>{setBoxes(v);setUrl('')}} setOrder={v=>{if(gridTools.includes(t.id)){setInput(v);setUrl('')}}}/>}
      {slide&&<label className="block">{slide[0]}: <b>{input||slide[3]}</b><input type="range" className="block w-full accent-indigo-600" min={slide[1]} max={slide[2]} value={input||slide[3]} onChange={e=>{setInput(e.target.value);setUrl('')}}/></label>}
      {/sign/.test(t.id)&&<SignPad onDone={f=>{setExtra(f);setUrl('')}}/>}
      {fields[t.id]?.map((label,i)=><input key={label} className="field" aria-label={label} placeholder={label} type={label.includes('assword')?'password':'text'} value={i?b:input} onChange={e=>{(i?setB:setInput)(e.target.value);setUrl('')}}/>)}
      {needsImage.includes(t.id)&&<label className="block text-sm">{t.id==='add-image'?'Image':'Signature image'} <input type="file" accept=".png,.jpg,.jpeg" onChange={e=>{setExtra(e.target.files[0]);setUrl('')}}/></label>}
      <button className="btn" disabled={busy||!files.length} onClick={go}>{busy?'Processing…':t.name}</button>
      {busy&&<progress className="block w-full"/>}
      {err&&<p role="alert" className="text-red-600">{err}</p>}
      {url&&<Preview key={url} url={url} name={name} onClose={()=>setUrl('')}/>}
    </>}
    <h2 className="text-xl font-bold">Related tools</h2><Grid list={tools.filter(x=>x.cat===t.cat&&x.id!==t.id).slice(0,4)}/>
  </div>
}
