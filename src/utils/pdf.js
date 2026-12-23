import {fonts,hex} from './style'
const face=s=>StandardFonts[fonts[s.font][s.bold?1:0]]
import {PDFDocument,PDFName,PDFHexString,StandardFonts,degrees,rgb} from 'pdf-lib'
const parse=(s,n)=>{const out=[];for(const part of s.split(',')){const [a,b=a]=part.split('-').map(Number);if(!(a>=1&&b>=a&&b<=n))throw Error(`Enter pages from 1 to ${n}, e.g. 1-3,5`);for(let i=a;i<=b;i++)out.push(i-1)}return out}
const load=async f=>PDFDocument.load(await f.arrayBuffer())
export async function run(id,files,input,style){
  let out=await PDFDocument.create()
  const add=async(src,idx)=>(await out.copyPages(src,idx)).forEach(p=>out.addPage(p))
  if(/^(jpg|jpeg|png)-/.test(id)){
    for(const f of files){const b=await f.arrayBuffer();const img=id[0]==='p'?await out.embedPng(b):await out.embedJpg(b);out.addPage([img.width,img.height]).drawImage(img,{x:0,y:0})}
  }else if(id==='txt-to-pdf'){
    const font=await out.embedFont(StandardFonts.Helvetica)
    const lines=(await files[0].text()).replace(/\r/g,'').replace(/\t/g,'    ').split('\n').flatMap(l=>l.match(/.{1,85}/g)||[''])
    for(let i=0;i<lines.length;i+=50){const p=out.addPage([595,842]);lines.slice(i,i+50).forEach((l,j)=>p.drawText(l,{x:50,y:790-j*15,size:11,font}))}
  }else if(id==='merge-pdf'){
    for(const f of files){const s=await load(f);await add(s,s.getPageIndices())}
  }else{
    const src=await load(files[0]),all=src.getPageIndices(),n=all.length
    if(['split-pdf','extract-pages','reorder-pages'].includes(id))await add(src,parse(input,n))
    else if(id==='delete-pages'){const d=parse(input,n),keep=all.filter(i=>!d.includes(i));if(!keep.length)throw Error('At least one page must remain');await add(src,keep)}
    else if(id==='duplicate-pages'){const d=parse(input,n);for(const i of all){await add(src,[i]);if(d.includes(i))await add(src,[i])}}
    else{
      out=src
      const font=await out.embedFont(face(style)),ink=rgb(...hex(style.color))
      out.getPages().forEach((p,i)=>{const {width,height}=p.getSize()
        if(id==='rotate-pdf')p.setRotation(degrees(p.getRotation().angle+90))
        if(id==='add-page-numbers')p.drawText(`${i+1}`,{x:width/2,y:20,size:12,font,color:ink})
        if(id==='add-watermark')p.drawText(input||'CONFIDENTIAL',{x:width*.15,y:height*.25,size:48,font,rotate:degrees(45),color:ink,opacity:.35})
      })
      if(id==='remove-metadata'){['Title','Author','Subject','Creator','Producer'].forEach(k=>out['set'+k](''));out.setKeywords([]);out.catalog.delete(PDFName.of('Metadata'))}
    }
  }
  return new Blob([await out.save()],{type:'application/pdf'})
}

export async function applyBoxes(id,file,boxes,text,image,style){
  const doc=await load(file),font=await doc.embedFont(face(style)),ink=rgb(...hex(style.color)),pages=doc.getPages()
  let pic
  if(/image|sign/.test(id)){if(!image)throw Error('Add an image or draw a signature');const b=await image.arrayBuffer();pic=image.type==='image/png'?await doc.embedPng(b):await doc.embedJpg(b)}
  if(/add-text|comments/.test(id)&&!text)throw Error('Enter the text')
  const place=(p,b)=>{const {x,y,width:W,height:H}=p.getCropBox(),r=((p.getRotation().angle%360)+360)%360
    const at=(u,v)=>r===90?[x+v*W,y+u*H]:r===180?[x+(1-u)*W,y+v*H]:r===270?[x+(1-v)*W,y+(1-u)*H]:[x+u*W,y+(1-v)*H]
    const [a,c]=at(b.x,b.y),[d,e]=at(b.x+b.w,b.y+b.h),[px,py]=at(b.x,b.y+b.h)
    return {area:{x:Math.min(a,d),y:Math.min(c,e),width:Math.abs(d-a),height:Math.abs(e-c)},at:{x:px,y:py,rotate:degrees(r)},w:b.w*(r%180?H:W),h:b.h*(r%180?W:H)}}
  if(id==='crop-pdf'){for(const p of pages){const {area:a}=place(p,boxes[0]);p.setCropBox(a.x,a.y,a.width,a.height)}}
  else for(const b of boxes){const p=pages[b.page],s=place(p,b)
    if(id==='highlight-pdf')p.drawRectangle({...s.area,color:rgb(1,.9,0),opacity:.4})
    else if(pic)p.drawImage(pic,{...s.at,width:s.w,height:s.h})
    else if(id==='add-text')p.drawText(text,{...s.at,font,color:ink,size:Math.min(s.h*.7,s.w/font.widthOfTextAtSize(text,1))})
    else p.node.addAnnot(doc.context.register(doc.context.obj({Type:'Annot',Subtype:'Text',Rect:[s.area.x,s.area.y,s.area.x+20,s.area.y+20],Contents:PDFHexString.fromText(text)})))
  }
  return new Blob([await doc.save()],{type:'application/pdf'})
}
