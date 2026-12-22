import {COL,NAME,lobby,movable,isBot,describe} from "./game.js";
import {drawBoard} from "./board.js";
import {connect} from "./net.js";
import {play,setSound,unlock} from "./sound.js";
const $=id=>document.getElementById(id),FACE=["","⚀","⚁","⚂","⚃","⚄","⚅"];
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const id=store.get("id")||crypto.randomUUID();store.set("id",id);
$("name").value=store.get("name")||"";
// Phones are muted by default; the choice is remembered.
let loud=store.get("sound")=="on";
const soundLabel=()=>$("sound").textContent=loud?"Sound on":"Sound off";
setSound(loud);soundLabel();
addEventListener("click",()=>{if(loud)unlock()});
$("sound").onclick=()=>{loud=!loud;store.set("sound",loud?"on":"off");setSound(loud);soundLabel()};
let pad=store.get("mode")=="pad",sel=null,turnKey="";
let g=null,tut=-1,armed=0,note="",seen="";
const send=async body=>{note="";try{const d=await call({...body,id});if(d?.error)note=d.error}catch{note="No connection. Try again."}draw()};
const seat=()=>g.seats.findIndex(s=>s&&s.id==id);
const N=[-1,-1,-1,-1];
const STEPS=[
 ["Goal: get your four horses out, once round the board, and into the four dark squares of your colour.",[N,N],0,[]],
 ["You're Red. Tap the die. You need a 6 to bring a horse out of your corner stable.",[N,N],6,[[0,0]]],
 ["Tap the glowing horse, press Move, and it goes to your start square. A 6 means you roll again.",[[0,-1,-1,-1],N],0,[[0,0]]],
 ["You rolled a 4, so the horse moves 4 squares, clockwise.",[[4,-1,-1,-1],N],4,[[0,0]]],
 ["Green is 3 squares ahead and you have a 3. Land right on it!",[[4,-1,-1,-1],[33,-1,-1,-1]],3,[[0,0],[2,0]]],
 ["Green goes back to its stable. It needs a new 6 to come out.",[[7,-1,-1,-1],N],0,[[0,0]]],
 ["After one lap, a horse turns up your coloured lane, where no one can catch it.",[[51,-1,-1,-1],N],0,[[0,0]]],
 ["You can't overshoot the end or share a square. Here the back horse needs exactly a 1.",[[51,55,54,53],N],1,[[0,0]]],
 ["All four on the dark squares: Red wins!",[[52,55,54,53],N],0,[]]
];
function draw(){
  if(!g)return;
  const t=tut>=0,me=seat(),inLobby=!t&&g.phase=="lobby";
  $("lobby").hidden=!inLobby;$("board").hidden=inLobby;$("die").hidden=inLobby||(!t&&me<0);
  $("tnav").hidden=!t;$("menu").hidden=t;$("again").hidden=g.phase!="play";
  const banner=$("banner");
  $("picker").hidden=true;$("taunts").hidden=t||g.phase!="play"||me<0;
  $("mode").textContent=pad?"Show board":"Controller mode";$("mode").hidden=t||g.phase!="play"||me<0;
  if(pad&&!t&&g.phase=="play"&&me>=0)$("board").hidden=true;
  if(t){
    const [text,[red,green],die,glow]=STEPS[tut];
    drawBoard($("board"),{...lobby(),pos:[red,N,green,N]},null,null,glow);
    banner.textContent="Tutorial";banner.style.background=COL[0];$("msg").textContent=text;
    $("die").textContent=die?FACE[die]+" "+die:"Roll";$("die").style.background=COL[0];$("die").disabled=true;
    $("count").textContent=(tut+1)+" / "+STEPS.length;$("back").disabled=!tut;$("fwd").disabled=tut==STEPS.length-1;
    return;
  }
  if(inLobby){
    banner.textContent="Little Horses";banner.style.background=COL[2];$("msg").textContent=note;
    const box=$("colours");box.textContent="";
    NAME.forEach((n,p)=>{const s=g.seats[p],b=document.createElement("button");b.className="colour"+(p==me?" mine":"");b.style.background=COL[p];
      b.textContent=s?n+" · "+(p==me?"you":s.name):n;b.onclick=()=>{store.set("name",$("name").value.trim());send({do:"join",seat:p,name:$("name").value})};box.appendChild(b)});
    $("start").disabled=me<0;
    return;
  }
  // Join an empty (bot) colour part-way through
  if(me<0){
    const p=g.seats.findIndex(s=>!s);
    banner.textContent="Game in progress";banner.style.background=COL[2];
    drawBoard($("board"),g,null);$("die").hidden=true;
    const m=$("msg");m.textContent=note||g.last;
    if(p>=0){const b=document.createElement("button");b.className="btn";b.textContent="Take over "+NAME[p];b.onclick=()=>send({do:"join",seat:p,name:$("name").value});m.append(document.createElement("br"),b)}
    return;
  }
  const mine=g.turn==me&&g.win===null;
  const can=mine?movable(g):[],key=g.turn+":"+g.die;
  if(key!=turnKey){turnKey=key;sel=null}
  if(sel===null&&g.sel&&mine)sel=g.sel-1;
  if(sel===null&&can.length==1)choose(can[0]);
  drawBoard($("board"),{...g,sel:mine&&sel!==null?sel+1:g.sel},me,choose);
  const who=isBot(g,g.turn)?"Bot":g.seats[g.turn].name;
  banner.textContent=g.win!==null?(g.win==me?"You win! 🏆":NAME[g.win]+" wins! 🏆"):mine?"Your turn, "+g.seats[me].name:NAME[g.turn]+"'s turn ("+who+")";
  banner.style.background=COL[g.win!==null?g.win:g.turn];
  $("msg").textContent=note||(can.length?"You rolled "+g.die+". Pick a horse, then press Move.":g.last);
  const d=$("die");d.textContent=g.die?FACE[g.die]+" "+g.die:"Roll 🎲";d.style.background=COL[g.turn];d.disabled=!mine||!!g.die;
  // Number buttons: always there in controller mode, otherwise only while choosing
  const box=$("picks");box.textContent="";box.className=pad?"cards":"";
  $("picker").hidden=!(pad||can.length);d.hidden=!pad&&!!can.length;
  for(let h=0;h<4;h++){
    const b=document.createElement("button"),ok=can.includes(h),info=describe(mine?g:{...g,die:0},me,h);
    b.className="pick"+(sel===h&&ok?" chosen":"");b.disabled=!ok;b.style.setProperty("--c",COL[me]);b.setAttribute("aria-pressed",sel===h&&ok);
    const n=document.createElement("b");n.textContent=h+1;b.append(n);
    if(pad){const s=document.createElement("span");s.textContent=info.what||info.where;const w=document.createElement("small");w.textContent=info.what?info.where:"";s.append(w);b.append(s)}
    b.onclick=()=>choose(h);box.append(b);
  }
  const m=$("move");m.disabled=!(can.includes(sel));m.textContent=can.includes(sel)?"Move horse "+(sel+1)+" · "+describe(g,me,sel).what:"Pick a horse";
}
function choose(h){
  if(!movable(g).includes(h))return;
  sel=h;send({do:"select",horse:h});
}
$("move").onclick=()=>{$("move").disabled=true;send({do:"move",horse:sel})};
$("mode").onclick=()=>{pad=!pad;store.set("mode",pad?"pad":"board");draw()};
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>send({do:"taunt",kind:b.dataset.t}));
$("die").onclick=()=>{$("die").disabled=true;send({do:"roll"})};
$("start").onclick=()=>send({do:"start"});
$("tut").onclick=()=>{tut=0;draw()};
$("fwd").onclick=()=>{tut++;draw()};
$("back").onclick=()=>{tut--;draw()};
$("exit").onclick=()=>{tut=-1;draw()};
$("again").onclick=()=>{
  if(armed){clearTimeout(armed);armed=0;$("again").textContent="New game";send({do:"reset"});return}
  $("again").textContent="Tap again to restart for everyone";armed=setTimeout(()=>{armed=0;$("again").textContent="New game"},3000);
};
const call=connect(s=>{const j=JSON.stringify(s);if(j==seen)return;seen=j;play(s);g=s;note="";draw()},id);
