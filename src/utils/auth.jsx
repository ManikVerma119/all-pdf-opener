import {createContext,useContext,useEffect,useState} from 'react'
import {supabase} from './supabase'
const Ctx=createContext()
export const useAuth=()=>useContext(Ctx)
export function AuthProvider({children}){
  const [s,set]=useState({loading:true}),[recovery,setRecovery]=useState(false)
  const load=async user=>{
    if(!user)return set({loading:false})
    const {data,error}=await supabase.from('profiles').select('*').eq('id',user.id).maybeSingle()
    const owner=data?.role==='owner',admin=owner||data?.role==='admin'
    set({loading:false,user,profile:data,admin,owner,pro:admin||new Date(data?.pro_until)>new Date(),error:error?.message})
  }
  useEffect(()=>{const {data}=supabase.auth.onAuthStateChange((e,session)=>{if(e==='PASSWORD_RECOVERY')setRecovery(true);setTimeout(()=>load(session?.user))});return()=>data.subscription.unsubscribe()},[])
  return <Ctx.Provider value={{...s,recovery,setRecovery,refresh:()=>load(s.user)}}>{children}</Ctx.Provider>
}
