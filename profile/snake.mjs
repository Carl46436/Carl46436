// Move by one cell at a time and visit active dates in each column.
export function pathFor(counts,pad){
  const end=Math.floor((pad+counts.length-1)/7),rows=new Map()
  counts.forEach((n,i)=>{
    if(!n)return
    const col=Math.floor((pad+i)/7)
    if(!rows.has(col))rows.set(col,[])
    rows.get(col).push((pad+i)%7)
  })
  let x=0,y=pad
  const path=[[x,y]]
  function vertical(target){
    while(y!==target){y+=Math.sign(target-y);path.push([x,y])}
  }
  for(let col=0;col<=end;col++){
    if(col===end&&col>0&&y>(pad+counts.length-1)%7)vertical((pad+counts.length-1)%7)
    if(col>x)path.push([++x,y])
    const active=rows.get(col)
    if(!active){
      if(col%5===2&&col<end) vertical(col%10===2?5:1)
      continue
    }
    const lo=active[0],hi=active.at(-1)
    if(Math.abs(y-lo)<=Math.abs(y-hi)){vertical(lo);vertical(hi)}
    else{vertical(hi);vertical(lo)}
  }
  if(path.length===1)path.push([x+1,y])
  return path
}
export function snake(counts,pad,step,p){
  const path=pathFor(counts,pad)
  const total=path.length+16
  const move=path.map(([x,y],i)=>`${(100*i/total).toFixed(3)}%{transform:translate(${(x*step).toFixed(2)}px,${(y*step).toFixed(2)}px)}`).join('')
  const duration=Math.max(18,total*.124)
  let html=`<style>
   @keyframes slither{${move}}
   @keyframes showSnake{0%,100%{opacity:0}2%,${(path.length-1)*100/total-2}%{opacity:1}${(path.length-1)*100/total}%{opacity:0}}
   .snake{display:none}
   @media (prefers-reduced-motion:no-preference){
    .snake{display:inline}
    .snake .seg{opacity:0;animation:slither ${duration}s linear var(--wait) infinite,showSnake ${duration}s linear var(--wait) infinite}
   }</style><g class="snake" transform="translate(${43+(step-3.8)/2} ${132+(step-3.8)/2})">`
  for(let i=7;i>=0;i--){
    const r=10-i*.85
    html+=`<g class="seg" style="--wait:${(i*duration/total-2.3).toFixed(3)}s"><rect x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" rx="4" fill="${i===0?p.fg:i<4?p.accent:p.heat[3]}" stroke="${p.bg}" stroke-width="1.5"/>`
    if(i===0)html+=`<path fill="${p.bg}" d="M1 -6h5v4H1zM1 2h5v4H1z"/><path stroke="${p.accent}" fill="none" stroke-width="2" d="M9 0h5l3 -3m-3 3 3 3"/>`
    html+='</g>'
  }
  return html+'</g>'
}
