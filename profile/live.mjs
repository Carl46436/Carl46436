// Offline helpers and bounded anonymous checks of configured public homepages.
export function sceneAt(when) {
  const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Manila',hour:'2-digit',hourCycle:'h23'}).format(when))
  return h<5 || h>=22?'midnight':h<12?'morning':h<17?'afternoon':h<19?'sunset':'evening'
}
export function months(activity,to){
  const [year,month]=to.split('-').map(Number)
  const list=Array.from({length:12},(_,i)=>new Date(Date.UTC(year,month-12+i,1)).toISOString().slice(0,7))
  const counts=new Map(list.map(k=>[k,0]))
  const end=Date.parse(to+'T00:00:00Z')
  activity.forEach((v,i)=>{
    const key=new Date(end-86400000*(activity.length-1-i)).toISOString().slice(0,7)
    if(counts.has(key))counts.set(key,counts.get(key)+v)
  })
  return Array.from(counts)
}
export function weekly(activity){
  const days=activity.slice(-84)
  return Array.from({length:12},(_,n)=>days.slice(n*7,n*7+7).reduce((a,b)=>a+b,0))
}
export function latest(repos,login,exclude=[]){
  const skip=new Set([login,...exclude].map(s=>s.toLowerCase()))
  return repos.filter(r=>!skip.has(r.name.toLowerCase()) && !r.isArchived && !r.isFork && !r.isPrivate &&
    /^[a-z0-9._-]+$/i.test(r.name) && r.languages?.totalSize>0 && Number.isFinite(Date.parse(r.pushedAt)))
    .sort((a,b)=>Date.parse(b.pushedAt)-Date.parse(a.pushedAt)||a.name.localeCompare(b.name))
    .slice(0,3).map(r=>({name:r.name,language:r.primaryLanguage?.name??'Code',pushedAt:r.pushedAt}))
}
export function inspect(status,html,marker){
  if(status===404||status===410||status>=500)return 'unavailable'
  if(status<200||status>=300||!marker)return 'unverified'
  const title=html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]||''
  return title.toLowerCase().replace(/\s/g,'').includes(marker.toLowerCase())?'online':'unverified'
}
export async function checkSite({url,marker},get=fetch){
  try {
    if(new URL(url).protocol!=='https:')return 'unverified'
    const response=await get(url,{headers:{Accept:'text/html','User-Agent':'CarlDev-Homepage-Check/3.0'},signal:AbortSignal.timeout(11000),redirect:'error'})
    const reader=response.body?.getReader()
    let html=''
    if(reader){
      const decode=new TextDecoder()
      try {
        while(html.length<65536&&!/<\/title>/i.test(html)){
          const {value,done}=await reader.read()
          if(done)break
          html+=decode.decode(value,{stream:true})
        }
      }finally{await reader.cancel().catch(()=>{})}
    }
    return inspect(response.status,html,marker)
  } catch {return 'unverified'}
}
export async function monitor(projects){
  return {checkedAt:new Date().toISOString(),sites:await Promise.all(projects.map(async p=>({
    name:p.name,status:await checkSite({url:p.site??p.url,marker:p.name})
  })))}
}
