// Shared, hand-drawn side profile. The nose points left, paws rest at y=31.
export const stride=`
@keyframes stepA{0%,100%{transform:translate(2px,0)}25%{transform:translate(-1px,-2px)}50%{transform:translate(-3px,0)}75%{transform:translate(0,0)}}
@keyframes stepB{0%,100%{transform:translate(-3px,0)}25%{transform:translate(0,0)}50%{transform:translate(2px,0)}75%{transform:translate(-1px,-2px)}}
@keyframes trot{50%{transform:translateY(-1px)}}
@keyframes curl{50%{transform:rotate(10deg)}}
@media(prefers-reduced-motion:no-preference){
 .legA{animation:stepA .54s steps(3) infinite}.legB{animation:stepB .54s steps(3) infinite}
 .torso{animation:trot .27s steps(2) infinite}.curl{transform-origin:36px 18px;animation:curl .85s steps(4) infinite}
}`
export function tabby(){
 const paw=(x,f,near)=>`<g class="leg${f}"><path fill="#251427" d="M${x} 19h7v13h-9v-5h2Z"/><path fill="${near?'#fa873f':'#ad4139'}" d="M${x+1} 20h5v9h-5Z"/><path fill="${near?'#ffeaba':'#d67b55'}" d="M${x} 28h6v2h-7v-1h1Z"/></g>`
 return `<g shape-rendering="crispEdges">
 ${paw(13,'B',false)}${paw(26,'A',false)}
 <g class="torso">
 <g class="curl" fill="none"><path stroke="#231328" stroke-width="7" d="M34 18h6v-4h4V4h-4V2h-3"/><path stroke="#f58948" stroke-width="4" d="M34 18h6v-4h4V4h-4V2h-3"/><path stroke="#ae4539" stroke-width="2" d="M42 9h4M42 13h4"/></g>
 <path fill="#241528" d="M8 14h5v-3h21v2h4v3h2v8h-3v2H11v-2H8Z"/>
 <path fill="#ed7538" d="M10 15h6v-2h17v2h4v3h1v5H12Z"/>
 <path fill="#ffe5b1" d="M13 21h18v3H13Z"/>
 <path fill="#b74333" d="M21 13h3v5h-3ZM26 13h3v4h-3ZM31 13h2v5h-2Z"/>
 <path fill="#221328" d="M1 9V1h4v2h3v2h5V3h3V1h4v10h2v8h-3v3H6v-2H2v-2H0v-7h1Z"/>
 <path fill="#ff9546" d="M3 11V5h2v2h11V5h2v7h2v6h-3v2H5v-2H2v-7Z"/>
 <path fill="#c94d31" d="M7 7h2v3H7Zm5 0h2v4h-2Z"/>
 <path fill="#ffe8bc" d="M2 16h3v-2h6v2h4v3H5v-1H2Z"/>
 <path fill="#261322" d="M4 11h2v3H4Zm8 0h2v3h-2Zm-6 4h3v2H6Z"/>
 </g>${paw(9,'A',true)}${paw(30,'B',true)}</g>`
}
const star=`<path fill="#fff5b8" d="M0 -4h2v3h3v2H2v3H0V1h-3v-2h3Z"/>`
const coin=`<path fill="#722843" d="M2 0h6v2h2v9H8v2H2v-2H0V2h2Z"/><path fill="#ffb14e" d="M3 1h4v2h2v7H7v2H3v-2H1V3h2Z"/><path fill="#fff5ad" d="M3 3h2v6H3Z"/>`
export function arcade(){
 let skyline=''
 for(let i=0;i<27;i++){
   const x=i*13,y=28+(7*i)%14
   skyline+=`<path fill="#542946" d="M${x} ${y}h12v22h-12Z"/><path stroke="#ab5265" stroke-width="1" d="M${x+2} ${y+3}h2m3 0h2m-7 3h2"/>`
 }
 let grid=''
 for(let j=0;j<32;j++)grid+=`<path fill="#844058" d="M${10*j} 45h9v2h-9Zm5 4h4v2h-4Z"/>`
 return `<style>${stride}
 @keyframes run{0%{transform:translateX(-52px)}88%,100%{transform:translateX(331px)}}
 @keyframes jump{0%,22%,42%,49%,69%,100%{transform:none}32%,59%{transform:translateY(-13px)}}
 @keyframes sparkle{50%{opacity:.25}}
 @keyframes pickup{0%,100%{opacity:1}1%,54%{opacity:0}57%{opacity:1}}
 @media(prefers-reduced-motion:no-preference){.run{animation:run 10s linear -1.5s infinite}.jump{animation:jump 10s ease-in-out -1.5s infinite}
 .coin{animation:pickup 10s step-end infinite}.shine{animation:sparkle 1.9s steps(3) infinite}}
 </style>
 <defs><clipPath id="level"><rect x="1" y="1" width="1278" height="274" rx="22"/></clipPath>
 <linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#25132e"/><stop offset=".6" stop-color="#733347"/><stop offset="1" stop-color="#ee7954"/></linearGradient></defs>
 <g clip-path="url(#level)"><g transform="scale(4)" shape-rendering="crispEdges"><rect width="320" height="69" fill="url(#sunset)"/>
 <g transform="translate(0 17)"><path fill="#ff9959" d="M238 34v-8h3v-4h4v-2h11v2h4v4h3v8z"/>
 <path fill="#ffda8d" d="M240 28h21v2h-21zm5-6h11v2h-11z"/>
 <path fill="#8f3e56" d="M0 41v-5h11v-4h8v-4h7v-5h8v5h11v3h9v3h64v-6h8v-4h6v-3h8v4h6v3h14v3h8v3h31v-5h10v-4h17v-3h6v5h6v6h37v-6h11v-4h8v4h6v4h9v4h11v9H0Z"/>
 ${skyline}<g class="shine">${[[12,-6],[48,7],[66,-5],[235,-4],[268,1],[310,-5]].map(([x,y])=>`<g transform="translate(${x} ${y}) scale(.6)">${star}</g>`).join('')}</g>
 <rect y="42" width="320" height="10" fill="#3e1c33"/><rect y="42" width="320" height="2" fill="#fc956b"/>${grid}
 <path fill="#fbe39b" d="M284 12h2v30h-2Z"/><path fill="#ff4c59" d="M286 13h17v2h-2v2h-3v2h3v2h2v2h-17Z"/><path fill="white" d="M289 16h2v1h1v-1h2v3h-1v1h-1v1h-1v-1h-1v-1h-1Z"/>
 <g transform="translate(108 19)"><g class="coin" style="animation-delay:1.37s">${coin}</g></g>
 <g transform="translate(226 19)"><g class="coin" style="animation-delay:4.08s">${coin}</g></g>
 <g class="run" transform="translate(137 0)"><g class="jump"><g transform="translate(40 16) scale(-.82 .82)">${tabby()}</g></g></g>
 </g></g></g>`
}
