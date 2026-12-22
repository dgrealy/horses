import {COL,NAME,TRACK,HOME,sq,isBot} from "./game.js";
import {drawBoard} from "./board.js";
import {connect} from "./net.js";
import qrcode from "./qr.mjs";
import {play,events,unlock,setSound,audible} from "./sound.js";
const $=id=>document.getElementById(id);
let seen="",prev=null;
const FACE=["","⚀","⚁","⚂","⚃","⚄","⚅"];
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
const timers={};
function flash(id,text,colour,ms){
  const e=$(id);e.textContent=text;e.style.background=colour;e.hidden=false;
  clearTimeout(timers[id]);timers[id]=setTimeout(()=>e.hidden=true,ms);
}
// Hop the moved horse along the squares it passed.
function hop(a,b){
  const cell=$("board").clientWidth/15,at=(p,s)=>s<=50?TRACK[sq(p,s)]:HOME[p](s-50);
  b.pos.forEach((horses,p)=>horses.forEach((s,h)=>{
    const was=a.pos[p][h],el=document.querySelector('[data-horse="'+p+'-'+h+'"]');
    if(was<0||s<=was||!el||!el.animate||still)return;
    const [r,c]=at(p,s),frames=[];
    for(let i=was;i<=s;i++){
      const [y,x]=at(p,i),move="translate("+(x-c)*cell+"px,"+(y-r)*cell+"px)";
      frames.push({transform:move});
      if(i<s){const [ny,nx]=at(p,i+1);frames.push({transform:"translate("+((x+nx)/2-c)*cell+"px,"+((y+ny)/2-r-.6)*cell+"px) scale(1.25)"})}
    }
    el.animate(frames,{duration:(s-was)*160,easing:"linear"});
  }));
}
function moments(a,b){
  const list=events(a,b),who=q=>b.seats[q]?.name||NAME[q]+" bot";
  if(list.includes("dice"))flash("die",FACE[b.die]+" "+b.die,COL[b.turn],1100);
  if(list.includes("capture")){
    let eaten,eater;
    b.pos.forEach((horses,q)=>horses.forEach((s,h)=>{const was=a.pos[q][h];if(s<0&&was>=0)eaten=q;else if(s!==was)eater=q}));
    flash("splash","💥 "+who(eater)+" sent "+who(eaten)+" home!",COL[eater],2600);
  }else if(list.includes("win"))flash("splash","🏆 "+who(b.win)+" wins!",COL[b.win],8000);
  if(list.some(n=>["laugh","neigh","nooo"].includes(n))&&b.taunt&&b.taunt.time!==a.taunt?.time)
    flash("bubble",who(b.taunt.seat)+": "+{laugh:"😂 Ha ha!",neigh:"🐴 Neigh!",nooo:"😱 Nooo!"}[b.taunt.kind],COL[b.taunt.seat],2500);
  hop(a,b);
}
// The TV has sound on by default.
let muted=false;
const label=()=>$("sound").textContent=muted?"Sound off":audible()?"Sound on":"Press OK or click for sound";
const wake=()=>{if(!muted)unlock().then(label)};
setSound(true);label();wake();
addEventListener("keydown",wake);
addEventListener("click",e=>{if(e.target.id!="sound")wake()});
$("sound").onclick=()=>{if(audible())muted=true;else muted=false;setSound(!muted);if(!muted)unlock().then(label);label()};
connect(g=>{
  const j=JSON.stringify(g);if(j==seen)return;seen=j;
  play(g);
  drawBoard($("board"),g,null);
  const playing=g.phase=="play";
  if(prev&&prev.phase=="play"&&playing)moments(prev,g);
  prev=g;
  $("title").textContent=g.win!==null?NAME[g.win]+" wins! 🏆":playing?NAME[g.turn]+"'s turn":"Little Horses";
  $("msg").textContent=!playing?"Scan, pick a colour, then press Start.":g.die&&!isBot(g,g.turn)?g.seats[g.turn].name+" rolled "+g.die:g.last;
  const box=$("seats");box.textContent="";
  NAME.forEach((n,p)=>{const d=document.createElement("div");d.className="seat"+(playing&&g.turn==p&&g.win===null?" now":"");d.style.background=COL[p];d.textContent=n+" · "+(g.seats[p]?g.seats[p].name+(g.seats[p].auto?" 🤖":""):playing?"Bot":"free");box.appendChild(d)});
  $("qr").hidden=$("hint").hidden=playing;
  $("stage").classList.toggle("on",playing);
});
const r=await fetch("/api/link");
if(r.ok){const q=qrcode(0,"M");q.addData((await r.json()).url);q.make();$("qr").innerHTML=q.createSvgTag({scalable:true,margin:0})}
