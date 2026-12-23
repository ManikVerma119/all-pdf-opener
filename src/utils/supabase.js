import {createClient} from '@supabase/supabase-js'
export const URL_='https://pcfdchdbqmgrqyvojyla.supabase.co'
export const supabase=createClient(URL_,'sb_publishable_LGh0QUcFNaVnt9zqxL90bQ_s9i1mBnA')
// a sleeping server needs a moment to wake up, so try again before showing an error
async function retry(url,opts,left=4){
  try{const r=await fetch(url,opts);if(![502,503,504].includes(r.status)||!left)return r}catch(e){if(!left)throw e}
  await new Promise(ok=>setTimeout(ok,(5-left)*4000));return retry(url,opts,left-1)
}
export async function apiFetch(url,opts={}){
  const {data}=await supabase.auth.getSession(),t=data.session?.access_token
  return retry(url,{...opts,headers:{...(t&&{Authorization:`Bearer ${t}`}),...(opts.json&&{'Content-Type':'application/json'})}})
}
// change these two before launch
export const PLANS={trial:{name:'10 Days',price:10,days:10,per:'10 days'},monthly:{name:'Monthly',price:99,days:30,per:'month'},yearly:{name:'Yearly',price:999,days:365,per:'year'}}
export const FREE=new Set('compress-image resize-image crop-image rotate-image flip-image convert-to-jpg convert-to-png convert-to-webp merge-pdf split-pdf rotate-pdf jpg-to-pdf jpeg-to-pdf png-to-pdf txt-to-pdf pdf-to-jpg pdf-to-png pdf-to-txt'.split(' '))
export const isFree=t=>t.cat==='reader'||t.cat==='viewer'||FREE.has(t.id)
