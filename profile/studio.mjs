// Original 172 x 128 pixel scene. Static layers are drawn once at build time.
// The embedded SVG animates small, independent sprites without scripts.
import sharp from 'sharp'
import {tabby,stride} from './arcade.mjs'
const W=172,H=128
function surface(){
  const bytes=Buffer.alloc(W*H*4)
  function r(x,y,w,h,color){
    x=Math.round(x);y=Math.round(y)
    const c=parseInt(color.slice(1),16)
    for(let row=Math.max(0,y);row<Math.min(H,y+h);row++)
      for(let a=Math.max(0,x);a<Math.min(W,x+w);a++)
        bytes.writeUInt32BE((c*256+255)>>>0,(row*W+a)*4)
  }
  function l(color,...pts){
    for(let i=0;i<pts.length-2;i+=2){
      const [x,y,u,v]=pts.slice(i,i+4),n=Math.max(1,Math.abs(u-x),Math.abs(v-y))
      for(let z=0;z<=n;z++) r(x+(u-x)*z/n,y+(v-y)*z/n,1,1,color)
    }
  }
  function poly(color,...a){
    const ys=a.filter((_,i)=>i%2)
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const xs=[]
      for(let i=0;i<a.length;i+=2){
        const [x1,y1]=a.slice(i,i+2),j=(i+2)%a.length,x2=a[j],y2=a[j+1]
        if((y1>y)!==(y2>y)) xs.push(Math.round(x1+(y-y1)*(x2-x1)/(y2-y1)))
      }
      xs.sort((a,b)=>a-b)
      for(let k=0;k<xs.length;k+=2)r(xs[k],y,xs[k+1]-xs[k],1,color)
    }
  }
  function oval(x,y,rx,ry,c){
    for(let b=-ry;b<=ry;b++){
      let a=Math.round(rx*Math.sqrt(1-b*b/(ry*ry)))
      r(x-a,y+b,a*2+1,1,c)
    }
  }
  async function image(cls=''){
    const data=await sharp(bytes,{raw:{width:W,height:H,channels:4}}).png({compressionLevel:9}).toBuffer()
    return `<image width="172" height="128" class="${cls}" style="image-rendering:pixelated" href="data:image/png;base64,${data.toString('base64')}"/>`
  }
  return {r,l,poly,oval,image}
}
const ink='#160f21', hair='#241c33', hairHi='#4b3547', skin='#f59d68', skinHi='#ffcc83', shadow='#ba5546', shade='#813440', red='#c52d41', coral='#fa5751'
function city(scene){
  const day=['morning','afternoon','sunset'].includes(scene),sunset=scene==='sunset'
  const s=surface(),{r,l,oval,poly}=s
  let seed=629
  const random=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
  const sky={
    morning:['#80bdd2','#a1d3da','#b5dfd8','#ffe0b4','#ffd095','#ffab7a','#e98f78','#e67870'],
    afternoon:['#4685bc','#5598ce','#67adda','#80c8eb','#98daed','#ace9ed','#ffd895','#ffb080'],
    sunset:['#6e467e','#a35083','#d76178','#ff8866','#ffb668','#ffd28b','#ff9a64','#e56356'],
    evening:['#30234b','#402958','#653663','#a04467','#d95366','#e6656a','#ff8570','#f58a5a'],
    midnight:['#0c1331','#131b3c','#1a2450','#262f60','#3e3768','#554175','#864260','#cc5471']
  }[scene]
  sky.forEach((c,i)=>r(0,i*9,W,9,c));r(0,72,W,56,sky[7])
  if(!day)for(let i=0;i<54;i++)r(random(W),random(44),1,1,i%4?'#7879be':'#f9e1c9')
  const sunY=sunset?33:scene==='afternoon'?11:scene==='morning'?26:20
  oval(110,sunY,14,14,sunset?'#ff9f71':day?'#fbdda3':'#45446e')
  oval(110,sunY,10,10,day?'#fff5c4':'#fff0cf')
  if(!day)oval(114,17,9,9,sky[2])
  for(let i=0;i<16;i++){
    const x=random(W),y=8+random(40),c=sunset?'#ffab85':day?'#f7f1d8':sky[3]
    r(x,y,random(14)+6,2,c);r(x+5,y-2,random(8)+2,2,c)
  }
  const hills=sunset?'#984765':day?'#8995a3':'#55305b'
  poly(hills,0,62,35,48,63,65,83,46,100,53,126,35,146,52,172,45,172,80,0,80)
  const city=sunset?['#834060','#612c55','#371b40']:day?['#7d8598','#676884','#494462']:['#383255','#242248','#191931']
  for(let i=0;i<3;i++)for(let x=1;x<W;){
    let width=7+random(12), y=31+i*16+random(24)
    r(x,y,width,100-y,city[i]);r(x,y,width,1,day?'#ffc292':'#9e6079')
    if(random(3)===0){r(x+3,y-4,4,4,city[i]);r(x+4,y-10,1,10,city[i]);r(x+4,y-10,1,1,coral)}
    for(let a=x+2;a<x+width-1;a+=4)for(let b=y+3;b<94;b+=5){
      let lit=random(8)
      if(lit<5)r(a,b,2,random(2)+1,lit===0?'#ffb36f':lit===1?'#df6570':day?'#a8b4c1':'#475190')
    }
    x+=width+random(3)
  }
  for(const x of [16,87,143]){
    r(x,0,4,95,ink);r(x+4,0,1,95,day?'#ae7262':'#714669')
  }
  r(0,84,W,10,ink);r(0,84,W,2,'#6c3947')
  l(ink,12,0,18,7,32,11,51,13,68,13,86,10,98,6,106,0)
  for(const [x,y] of [[20,8],[34,12],[46,13],[60,14],[75,12],[87,10],[98,6]]){
    r(x,y,1,3,ink);r(x-1,y+2,3,3,'#f17d51');r(x,y+2,1,2,'#fff5a6')
  }
  // Monitor, beveled bezel, editor and stand
  poly(ink,113,37,170,31,170,90,113,86)
  poly('#493352',115,37,169,32,169,88,115,85)
  poly('#19172e',117,40,167,35,167,85,117,82)
  l('#c57576',114,37,169,31)
  r(118,42,3,37,'#302744');r(123,43,1,35,'#46334c')
  for(let j=0;j<11;j++){
    const x=126+3*(j%3),y=44+j*3
    r(x,y,4+random(6),1,['#fa657d','#ffb15a','#78cfc9'][j%3])
    r(x+10,y,3+random(8),1,['#8c87db','#a4dae0','#e45569'][j%3])
    if(j%3===0)r(x+20,y,6+random(6),1,'#bb75a6')
  }
  for(let x=0;x<3;x++)r(119+3*x,40,2,1,[coral,'#ffdc81','#88c396'][x])
  r(136,86,11,7,ink);r(130,93,24,2,ink);r(137,87,2,6,'#403042')
  // A wooden desk lit by the window.
  r(0,95,172,33,'#653042');r(0,95,172,1,'#ee7c62')
  for(let i=0;i<33;i++)r(random(W),96+random(28),random(25)+3,1,i%2?'#7d3c47':'#54263a')
  r(0,122,172,6,'#31192c');r(0,121,172,1,'#b9564f')
  return s
}
function character(){
  const s=surface(),{r,l,oval,poly}=s
  // Chair and jacket
  poly(ink,5,103,5,60,12,53,29,54,34,73,31,103)
  poly('#56213a',7,103,7,61,13,56,27,56,24,63,12,64,11,103)
  poly(ink,8,109,12,87,22,74,20,66,26,61,44,63,67,72,78,79,90,94,97,96,95,105,48,106,33,110)
  poly('#302038',13,107,16,85,26,74,23,68,28,64,41,66,57,72,73,79,83,97,58,102,34,107)
  poly('#51314b',21,80,23,71,29,66,42,68,56,76,44,73,28,73)
  poly(ink,25,74,37,76,57,88,50,89,36,82)
  poly('#43273f',38,79,54,85,57,93,41,85)
  poly('#8e293f',40,69,58,69,67,76,60,88,52,83)
  poly('#e94243',44,72,55,76,62,81,59,86,56,82)
  poly(ink,68,82,70,91,83,101,82,95)
  l('#805066',60,90,60,101);l('#ba645c',65,87,67,98)
  r(59,98,2,3,'#fc9263');r(67,96,2,3,'#fc9263')
  // Head, backlit hair and right profile
  poly(ink,27,33,75,35,76,47,74,52,77,57,75,62,74,70,68,77,58,79,51,77,43,70,36,67,31,62,30,54,26,47)
  poly(hair,27,38,42,40,49,52,44,68,36,65,33,59,29,55,30,50,26,48)
  poly(shade,42,53,61,48,68,73,59,78,49,73,40,65)
  poly(skin,44,48,50,42,72,44,73,55,71,59,74,62,72,70,67,75,59,76,54,73,46,66,41,60)
  poly(skinHi,51,46,71,44,73,54,70,60,73,62,70,69,68,72,63,73,64,70,53,66,49,60)
  poly(shadow,48,59,60,60,60,63,53,64,48,62)
  oval(40,59,5,6,ink);oval(40,59,4,5,skin);r(38,57,3,3,shadow);r(40,59,2,3,shadow)
  poly(hair,28,40,37,38,73,39,76,43,72,47,68,48,69,44,60,49,56,48,58,45,49,49,45,55,44,60,41,53,36,52)
  l(hairHi,30,46,35,49,37,48);r(34,51,2,2,hairHi)
  // Brows, angular glasses and nose.
  r(50,50,9,1,hair);r(68,49,5,1,hair)
  r(43,53,7,2,ink);r(48,52,15,2,ink);r(48,53,2,7,ink);r(61,53,2,7,ink)
  r(50,60,11,2,ink);r(62,54,5,2,ink);r(66,51,11,2,ink);r(66,53,2,6,ink)
  r(75,52,2,7,ink);r(68,59,7,2,ink);r(51,54,3,1,'#fff5bd');r(68,53,2,1,'#fff5bd')
  r(64,61,3,3,skin);r(65,64,3,1,shadow)
  r(61,68,6,1,shade);r(67,67,1,1,shade)
  // Cap and embroidered pixel emblem.
  poly(ink,23,40,24,29,27,22,34,16,44,13,57,13,68,17,74,23,76,33,85,35,87,39,82,42,48,44,37,46,26,44)
  poly('#383047',25,39,26,29,30,22,37,17,47,15,48,37,33,40)
  poly('#bf765d',33,36,34,25,40,18,49,15,58,15,68,19,73,26,74,34)
  poly('#ffe1a0',37,35,37,25,43,18,50,15,57,15,67,19,72,25,73,33,57,35)
  poly('#fff1bb',56,16,65,19,70,23,72,31,63,33,61,22)
  l('#764354',56,16,61,23,62,33)
  r(48,11,7,2,ink);r(49,11,5,1,'#e75449')
  poly('#392238',31,40,54,35,75,34,85,37,81,40,45,42)
  l(coral,40,37,54,35,74,34,83,36);l('#81324c',49,41,78,40,85,38)
  r(46,21,4,4,ink);r(47,19,2,2,ink);r(47,25,2,7,ink)
  l(ink,47,27,44,24,41,26,43,29,46,29);l(ink,49,27,52,24,55,26,53,29,50,29)
  r(44,30,8,1,ink);r(67,23,2,7,ink);r(65,25,6,2,ink);r(66,29,4,1,ink)
  return s
}

function desk(){
  const s=surface(),{r,l,oval,poly}=s
  // Cast shadows and keyboard
  oval(84,110,36,5,'#381a30');oval(142,111,28,6,'#411e2d')
  poly(ink,59,101,105,101,115,111,115,114,60,114,56,111)
  poly('#634460',60,102,104,102,112,111,58,111)
  r(62,112,50,1,'#6a3d55')
  // Coffee and enamel rim
  oval(28,115,15,3,'#301526');r(33,100,10,11,ink);r(34,102,7,6,'#ffac79');r(35,103,5,4,'#392037')
  r(17,97,20,17,ink);r(19,99,16,15,red);r(19,113,16,2,ink);r(19,99,3,13,coral);r(19,98,16,2,'#ffc07f')
  r(21,98,12,1,'#32162a');r(24,104,7,3,'#ffe2ad');r(25,107,5,1,'#ffe2ad');r(26,108,3,1,'#ffe2ad');r(27,109,1,1,'#ffe2ad')
  r(24,103,3,1,'#ffe2ad');r(28,103,3,1,'#ffe2ad')
  return s
}
function cat(){
  const s=surface(),{r,l,oval,poly}=s
  // Cat, forepaws and stripes
  const orange='#f28141',dark='#ad443e',cream='#ffe29f'
  oval(146,102,19,11,ink);oval(146,102,17,9,dark);oval(145,100,15,7,orange)
  for(let i=0;i<3;i++)r(143+i*5,94,2,5-i%2,dark)
  poly(ink,118,103,117,96,118,92,117,82,125,87,134,87,142,81,141,92,144,98,142,105,137,110,125,110)
  poly(orange,120,103,119,97,120,92,119,86,125,89,135,89,140,85,139,92,142,98,140,104,135,108,125,108)
  poly(dark,121,92,120,88,124,90);poly(dark,135,90,139,87,138,92)
  r(126,89,2,4,dark);r(130,89,2,5,dark);r(134,89,1,3,dark)
  oval(130,103,7,4,cream);r(129,100,3,1,shade);r(130,101,1,2,ink)
  r(125,103,5,1,shade);r(131,103,4,1,shade)
  r(117,100,6,1,cream);r(138,100,7,1,cream)
  for(const x of [120,134]){
    oval(x+4,110,6,4,ink);oval(x+4,110,5,3,cream);r(x+2,111,1,2,'#e68f62');r(x+5,111,1,2,'#e68f62')
  }
  return s
}
function arm(left){
  const s=surface(),{r,l,poly}=s
  if(left){
    poly(ink,20,91,28,84,39,87,47,99,59,99,66,96,74,97,81,102,79,106,74,106,69,104,64,107,40,111,34,109)
    poly('#402a43',23,92,30,86,38,89,46,100,54,100,54,106,40,109,35,107)
    poly('#56304a',30,88,37,89,44,99,40,97)
    l('#773649',38,104,45,101,52,101)
    r(55,100,4,6,'#831e36');r(57,100,2,6,coral)
    poly(skin,60,100,67,98,73,98,79,102,78,104,72,102,65,105,60,105)
    l(skinHi,64,99,71,98,77,101);l(shade,69,100,74,104);l(shade,65,101,69,104)
  }else{
    poly(ink,71,83,76,87,86,94,94,94,100,97,103,101,102,104,91,102,81,103,74,99)
    poly('#39283e',72,86,83,94,82,101,75,98)
    r(82,95,3,6,red);r(84,95,1,6,coral)
    poly(skin,86,96,93,95,99,98,101,102,94,100,92,102,86,101)
    l(skinHi,88,96,93,95,99,99);l(shade,92,97,96,101)
  }
  return s
}
const studioCss=`${stride}
@keyframes sleep{0%,25%,89%,100%{opacity:0}26%,88%{opacity:1}}
@keyframes dreaming{0%,25%,89%,100%{opacity:1}26%,88%{opacity:0}}
@keyframes bob{0%,100%{transform:translateY(1px)}50%{transform:translateY(-.5px)}}
@keyframes rise{0%,24%,90%,100%{transform:translateY(1px)}27%,88%{transform:translateY(-2px)}}
@keyframes nap{0%,34%,77%,100%{opacity:1}35%,76%{opacity:0}}
@keyframes prowl{0%,34%,77%,100%{opacity:0}35%,76%{opacity:1}}
@keyframes walk{0%,35%,76%,100%{transform:translate(120px,86px)}40%,71%{transform:translate(112px,89px)}55%,56%{transform:translate(46px,89px)}}
@keyframes turn{0%,55%,76%,100%{transform:none}56%,75%{transform:translateX(48px) scaleX(-1)}}
@keyframes snore{0%,100%{opacity:0;transform:translateY(3px)}30%{opacity:1}80%{opacity:.5;transform:translateY(-4px)}}
@keyframes codePulse{0%,100%{transform:scaleX(.2)}50%,75%{transform:scaleX(1)}}
@media(prefers-reduced-motion:no-preference){
 .nap{animation:nap 18s step-end infinite}.prowl{animation:prowl 18s step-end infinite,walk 18s linear infinite}
 .turn{animation:turn 18s step-end infinite}.doze{animation:rise 18s steps(3) infinite}
 .breathe{animation:bob 3s steps(2) infinite}.catEye{animation:sleep 18s step-end infinite}
 .catLid{animation:dreaming 18s step-end infinite}.zz{animation:snore 2.6s steps(5) infinite}
 .codeLine{animation:codePulse 3.8s steps(10) infinite;transform-origin:128px 78px}
}

@keyframes blink{0%,42%,46%,95%,100%{opacity:1}43%,45%,96%,98%{opacity:0}}
@keyframes closed{0%,42%,46%,95%,100%{opacity:0}43%,45%,96%,98%{opacity:1}}
@keyframes rain{to{transform:translate(-5px,29px)}}
@keyframes typeLeft{0%,22%,52%,78%,100%{transform:translateY(0)}8%,48%,67%{transform:translateY(1.6px)}35%,86%{transform:translateY(-1px)}}
@keyframes typeRight{0%,26%,59%,100%{transform:translateY(0)}17%,34%,75%{transform:translateY(1.5px)}50%,88%{transform:translateY(-1px)}}
@keyframes tail{0%,100%{transform:rotate(-4deg)}42%{transform:rotate(22deg)}60%{transform:rotate(14deg)}}
@keyframes rgb{0%,100%{fill:#ff385a}33%{fill:#6deded}67%{fill:#bd77fc}}
@keyframes steam{0%{opacity:0;transform:translate(0,0)}30%{opacity:.58}100%{opacity:0;transform:translate(2px,-11px)}}
@keyframes caret{50%{opacity:0}}
@media(prefers-reduced-motion:no-preference){
 .eye{animation:blink 5.3s step-end infinite}.shut{animation:closed 5.3s step-end infinite}

 .rain{animation:rain .76s linear infinite}.rain.slow{animation-duration:1.13s}
 .paw{transform-origin:156px 104px;animation:tail 3.6s ease-in-out infinite}
 .armL{animation:typeLeft 1.24s steps(2,end) infinite}.armR{animation:typeRight 1.02s steps(2,end) infinite}
 .key{animation:rgb 3.5s linear infinite}.steam{animation:steam 2.4s ease-out infinite}.caret{animation:caret 1.4s step-end infinite}
}`
function rainfall(day){
  let out=''
  for(let layer=0;layer<2;layer++){
    let d=''
    for(let i=0;i<26;i++){
      const x=13+(i*29+layer*9)%170,y=(i*17+layer*13)%29
      for(let j=-1;j<4;j++)d+=`M${x-5*j} ${y+j*29}l-1 ${layer?3:5}`
    }
    out+=`<path class="rain ${layer?'slow':''}" d="${d}" stroke="${day?'#ffffff':'#9ecaf5'}" stroke-width=".65" opacity="${layer?.39:.58}"/>`
  }
  return out
}
export async function studio(scene,bg){
  const day=['morning','afternoon','sunset'].includes(scene)
  const [back,boy,table,left,right]=await Promise.all([city(scene).image(),character().image(),desk().image(),arm(true).image('armL'),arm(false).image('armR')])
  let keys=''
  for(let i=0;i<3;i++)for(let j=0;j<12;j++)
    keys+=`<rect x="${61+j*3.6+i}" y="${103+i*3}" width="${i===2&&j===4?13.8:2.6}" height="1.7" fill="${['#ff5065','#f4ba86','#78e0ed'][Math.floor(j/4)]}" class="key" style="animation-delay:-${(j+2*i)*230}ms"/>`
  return `<style>${studioCss}</style><defs>
  <clipPath id="window"><path d="M17 0H172V31L113 37V84H17Z"/></clipPath>
  <clipPath id="studio"><rect x="1" y="1" width="1278" height="510" rx="23"/></clipPath>
  <linearGradient id="dusk"><stop stop-color="${bg}"/><stop offset=".95" stop-color="${bg}" stop-opacity="0"/></linearGradient>
  </defs><g clip-path="url(#studio)"><g transform="translate(592 0) scale(4)">
  ${back}<g clip-path="url(#window)">${day?'':rainfall(false)}</g>
  <rect x="128" y="77" width="24" height="1" fill="#e4edba" class="codeLine"/><rect x="153" y="76" width="2" height="2" fill="#fa635f" class="caret"/>
  ${boy}
  <path class="eye" fill="${ink}" d="M56 54h3v5h-3zM71 53h2v5h-2z"/>
  <path class="eye" fill="#fffbd2" d="M57 54h1v2h-1zM71 53h1v2h-1z"/>
  <path class="shut" opacity="0" fill="${ink}" d="M54 57h6v1h-6zM69 56h5v1h-5z"/>
  ${table}${keys}${right}${left}
  <rect x="19" y="99" width="16" height="14" fill="#c52d41"/><rect x="19" y="99" width="3" height="14" fill="#fa5751"/>
  <path fill="#ffe2ad" d="M24 103h3v1h1v-1h3v3h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1Z"/>
  <g transform="translate(18 96)"><rect width="19" height="4" fill="${ink}"/><rect x="1" y="2" width="16" height="2" fill="#ffc07f"/><rect x="3" y="2" width="12" height="1" fill="#371e26"/></g>
  <g class="nap">
  <g class="doze"><g class="breathe">
  <path d="M153 104h10v-6h3V86h-4v-4h-4" class="paw" fill="none" stroke="#271225" stroke-width="8"/>
  <path d="M153 104h10v-6h3V86h-4v-4h-4" class="paw" fill="none" stroke="#e86b3b" stroke-width="5"/>
  <path d="M163 95h6m-6-6h6" class="paw" fill="none" stroke="#8b3540" stroke-width="2"/>
  ${await cat().image()}
  <path fill="${ink}" class="catEye" opacity="0" d="M124 96h2v3h-2zM135 96h2v3h-2z"/>
  <path fill="${ink}" class="catLid" d="M122 98h5v1h-5zM134 98h5v1h-5z"/>
  </g></g>
  <g class="catLid"><g class="zz" stroke="#ffebad" stroke-width="1.5" fill="none">
  <path d="M141 80h5l-5 5h5m2-13h6l-6 6h6"/></g></g></g>
  <g class="prowl" opacity="0"><g class="turn">${tabby()}</g></g>
  <g stroke="#ffe3b0" stroke-width="1" fill="none">
  <path d="M24 96v-3h-2v-3h1v-2" class="steam" opacity=".5"/>
  <path d="M29 95v-3h2v-2h-1v-3" class="steam" style="animation-delay:-1.2s" opacity=".4"/>
  </g><rect width="19" height="128" fill="url(#dusk)"/></g></g>`
}
