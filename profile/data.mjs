const day=86400000
export const offset=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+day*n).toISOString().slice(0,10)
export const windowFor=to=>({from:offset(to,-364),to})
export function validate(d,login){
  const count=n=>Number.isSafeInteger(n)&&n>=0
  if(d.login!==login || d.from!==windowFor(d.to).from ||
    !['repos','followers','commits','issues','prs','stars'].every(k=>count(d[k])) ||
    !Array.isArray(d.activity)||d.activity.length!==365 || !d.activity.every(count) ||
    !d.languages||!Object.values(d.languages).every(count)) throw Error('Invalid or incomplete public snapshot')
  return d
}
export function streaks(days){
  let total=0,run=0,best=0,start=-1,end=-1,current=0
  days.forEach((n,i)=>{
    total+=n
    run=n?run+1:0
    if(run>best){ best=run;start=i-run+1;end=i }
    if(n||i<days.length-1) current=run
  })
  return {total,current,best,start,end}
}
export function shares(bytes){
  const sorted=Object.entries(bytes).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
  if(!sorted.length) return []
  const sum=items=>items.reduce((n,[,v])=>n+v,0)
  const total=sum(sorted)
  if(sorted.length>5) sorted.splice(4,Infinity,['Other',sum(sorted.slice(4))])
  const result=sorted.map(([label,v])=>[label,Math.floor(100*v/total)])
  const order=sorted.map(([,v],i)=>[i,(100*v)%total]).sort((a,b)=>b[1]-a[1])
  for(const [i] of order.slice(0,100-sum(result))) result[i][1]++
  return result.filter(([,n])=>n>0)
}
