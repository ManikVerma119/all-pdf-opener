import {Check,Crown} from 'lucide-react'
import {PLANS} from '../utils/supabase'
const perks=['Every PDF tool unlocked','Word, Excel and PowerPoint conversion','Edit, sign and protect PDFs','All image tools']
const save=Math.round(100-PLANS.yearly.price/(PLANS.monthly.price*12)*100)
export default function Pricing({plan,onPick,label='Choose'}){
  return <section className="rounded-[2rem] bg-linear-to-br from-slate-900 via-indigo-950 to-violet-900 p-6 text-white shadow-2xl md:p-12">
    <div className="text-center"><Crown size={44} className="mx-auto text-amber-400"/><h2 className="mt-3 text-3xl font-extrabold md:text-5xl">Upgrade to Pro</h2><p className="mt-2 text-indigo-200">One plan, every tool. Pay monthly or yearly.</p></div>
    <div className="mx-auto mt-8 grid max-w-5xl gap-5 md:grid-cols-3">
      {Object.entries(PLANS).map(([id,p])=><div key={id} className={`lift relative rounded-3xl border-2 bg-white p-7 text-slate-900 ${plan===id||(!plan&&id==='yearly')?'border-amber-400':'border-transparent'}`}>
        {id==='yearly'&&save>0&&<span className="absolute -top-3 right-5 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold">Best value · Save {save}%</span>}
        <b className="text-lg">{p.name}</b><p className="mt-2"><span className="text-5xl font-extrabold">₹{p.price}</span><span className="text-slate-500"> / {p.per}</span></p>
        <ul className="my-6 space-y-2 text-sm">{perks.map(x=><li key={x} className="flex gap-2"><Check size={18} className="flex-none text-emerald-600"/>{x}</li>)}</ul>
        <button className="btn w-full py-3!" onClick={()=>onPick(id)}>{label} {p.name}</button>
      </div>)}
    </div>
  </section>
}
