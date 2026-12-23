import {useEffect,useState} from 'react'
import {X,ShieldCheck,Zap} from 'lucide-react'
import {PLANS,apiFetch} from '../utils/supabase'
const script=()=>new Promise((ok,no)=>{if(window.Razorpay)return ok();const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=()=>no(Error('Payment window could not load'));document.body.appendChild(s)})
const post=async(url,body)=>{const r=await apiFetch(url,{method:'POST',body:JSON.stringify(body),json:true}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.detail||'Payment server error');return j}
export default function Checkout({plan,email,onClose,onPaid}){
  const p=PLANS[plan],[auto,setAuto]=useState(),[busy,setBusy]=useState(false),[err,setErr]=useState('')
  useEffect(()=>{apiFetch('/api/pay/config').then(r=>r.json()).then(j=>setAuto(j.enabled)).catch(()=>setAuto(false))},[])
  const pay=async()=>{setBusy(true);setErr('')
    try{const o=await post('/api/pay/order',{plan});await script()
      new window.Razorpay({key:o.key,order_id:o.order_id,amount:o.amount,currency:'INR',name:'ALL PDF OPENER',description:`Pro ${p.name}`,prefill:{email},theme:{color:'#4f46e5'},
        handler:async res=>{try{await post('/api/pay/verify',res);onPaid()}catch(e){setErr(e.message+'. If money was deducted, contact support with ID '+res.razorpay_payment_id)}setBusy(false)},
        modal:{ondismiss:()=>setBusy(false)}}).open()
    }catch(e){setErr(e.message);setBusy(false)}}
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-auto bg-slate-950/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Payment">
    <div className="my-auto w-full max-w-md overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl">
      <div className="flex items-start bg-linear-to-r from-indigo-600 to-violet-700 p-6 text-white"><div className="mr-auto"><p className="text-sm text-indigo-200">Pro · {p.name}</p><p className="text-4xl font-extrabold">₹{p.price}</p></div><button className="close" aria-label="Close payment" onClick={onClose}><X size={20}/></button></div>
      <div className="space-y-4 p-6 text-center">
        {auto===undefined&&<p>Loading…</p>}
        {auto&&<><p className="flex items-center justify-center gap-2 font-semibold"><Zap size={18} className="text-amber-500"/>Pro activates automatically after payment</p><button className="btn w-full py-3!" disabled={busy} onClick={pay}>{busy?'Please wait…':`Pay ₹${p.price} securely`}</button><p className="flex items-center justify-center gap-1 text-xs text-slate-500"><ShieldCheck size={14}/>UPI, cards and netbanking via Razorpay</p></>}
        {auto===false&&<p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Online payment is not available yet. Please try again later.</p>}
        {err&&<p role="alert" className="text-sm text-red-600">{err}</p>}
      </div>
    </div>
  </div>
}
