import {fonts} from './style'
const num=(v,d,min,max)=>{const n=v===''?d:Number(v);if(!(n>=min&&n<=max))throw Error(`Enter a number from ${min} to ${max}`);return n}
export async function runImage(id,file,a,boxes,style){
  const img=await createImageBitmap(file).catch(()=>{throw Error('This image could not be read')})
  let w=img.width,h=img.height,sx=0,sy=0,sw=w,sh=h,turn=0,filter='none'
  let type=['image/png','image/webp'].includes(file.type)?file.type:'image/jpeg',q=.92
  const box=boxes[0]
  if(/crop|watermark/.test(id)&&!box)throw Error('Drag on the image to mark an area')
  if(id==='resize-image'){w=num(a,800,1,8000);h=Math.round(sh*w/sw)}
  if(id==='crop-image'){sx=box.x*sw;sy=box.y*sh;sw*=box.w;sh*=box.h;w=Math.round(sw);h=Math.round(sh)}
  if(id==='rotate-image')turn=num(a,90,-360,360)*Math.PI/180
  if(id==='grayscale-image')filter='grayscale(1)'
  if(id==='blur-image')filter=`blur(${num(a,6,1,50)}px)`
  if(id==='brighten-image')filter=`brightness(${num(a,120,10,300)}%)`
  if(id==='image-contrast')filter=`contrast(${num(a,130,10,300)}%)`
  if(id==='invert-image')filter='invert(1)'
  if(id==='compress-image'){type='image/webp';q=num(a,60,10,95)/100}
  if(id.startsWith('convert-to-'))type='image/'+id.slice(11).replace('jpg','jpeg')
  const c=document.createElement('canvas'),cos=Math.abs(Math.cos(turn)),sin=Math.abs(Math.sin(turn))
  c.width=Math.round(w*cos+h*sin);c.height=Math.round(w*sin+h*cos)
  if(!c.width||!c.height||c.width*c.height>40e6)throw Error('Output size is not supported')
  const x=c.getContext('2d')
  if(type==='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}
  x.translate(c.width/2,c.height/2);x.rotate(turn)
  if(id==='flip-image')x.scale(-1,1)
  x.filter=filter;x.drawImage(img,sx,sy,sw,sh,-w/2,-h/2,w,h)
  if(filter!=='none'&&!('filter' in CanvasRenderingContext2D.prototype))softFilter(x,c,id,Number(a)||{'blur-image':6,'brighten-image':120,'image-contrast':130}[id])
  if(id==='watermark-image'){const t=a||'SAMPLE';x.textAlign='center';x.textBaseline='middle';x.fillStyle=style.color
    for(const m of boxes){x.font=`${style.bold?'bold ':''}${m.h*h*.7}px ${fonts[style.font][2]}`;const px=(m.x+m.w/2-.5)*w,py=(m.y+m.h/2-.5)*h;x.fillText(t,px,py,m.w*w)}}
  const blob=await new Promise(r=>c.toBlob(r,type,q))
  if(id==='compress-image'&&blob.size>=file.size)throw Error('Already well compressed. Try a lower quality')
  return {blob,ext:blob.type.split('/')[1].replace('jpeg','jpg')}
}

// Safari has no canvas filters, so apply the same effects by hand
export function softFilter(x,c,id,v){
  if(id==='blur-image'){const s=document.createElement('canvas'),k=Math.max(2,v/2);s.width=Math.max(1,c.width/k);s.height=Math.max(1,c.height/k);s.getContext('2d').drawImage(c,0,0,s.width,s.height);x.setTransform(1,0,0,1,0,0);x.imageSmoothingQuality='high';x.clearRect(0,0,c.width,c.height);x.drawImage(s,0,0,c.width,c.height);return}
  const d=x.getImageData(0,0,c.width,c.height),p=d.data
  for(let i=0;i<p.length;i+=4){const gray=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]
    for(let j=i;j<i+3;j++)p[j]=id==='grayscale-image'?gray:id==='invert-image'?255-p[j]:id==='brighten-image'?p[j]*v/100:(p[j]-128)*v/100+128}
  x.putImageData(d,0,0)
}
