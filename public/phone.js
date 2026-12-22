import {COL,NAME,lobby,movable,isBot,describe} from "./game.js";
import {drawBoard} from "./board.js";
import {connect} from "./net.js";
import {play,setSound,unlock,SOUNDS,ready} from "./sound.js";
const $=id=>document.getElementById(id),FACE=["","⚀","⚁","⚂","⚃","⚄","⚅"];
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const id=store.get("id")||crypto.randomUUID();store.set("id",id);
$("name").value=store.get("name")||"";
// Phones are muted by default; the choice is remembered.
let loud=store.get("sound")=="on";
const soundLabel=()=>$("sound").textContent=loud?"Sound on":"Sound off";
setSound(loud);soundLabel();
// Without vibration (iPhone), a gentle chime marks your turn even with game sounds off.
const canBuzz="vibrate" in navigator;
addEventListener("click",()=>{if(loud||!canBuzz)unlock()},true);
$("sound").onclick=()=>{loud=!loud;store.set("sound",loud?"on":"off");setSound(loud);soundLabel()};
let pad=store.get("mode")=="pad",sel=null,turnKey="",wasMine=null,pending=Promise.resolve();
let g=null,tut=-1,armed=0,note="",seen="";
const send=async body=>{note="";try{const d=await call({...body,id});if(d?.error)note=d.error}catch{note="No connection. Try again."}draw()};
const seat=()=>g.seats.findIndex(s=>s&&s.id==id);
const N=[-1,-1,-1,-1];
const STEPS=[
 ["Goal: get your four horses out, once round the board, and into the four dark squares of your colour.",[N,N],0,[]],
 ["You're Red. Tap the die. You need a 6 to bring a horse out of your corner stable.",[N,N],6,[[0,0]]],
 ["Tap the glowing horse twice and it goes to your start square. A 6 means you roll again.",[[0,-1,-1,-1],N],0,[[0,0]]],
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
  $("tnav").hidden=!t;$("again").hidden=g.phase!="play"||me<0;$("tut").hidden=t;
  const seated=!t&&g.phase=="play"&&me>=0,auto=seated&&!!g.seats[me].auto;
  $("auto").hidden=!seated||auto;$("leave").hidden=!seated;$("resume").hidden=!auto;
  const banner=$("banner");
  $("picks").hidden=true;$("emote").hidden=t||g.phase!="play"||me<0;
  if($("emote").hidden)$("taunts").hidden=true;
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
    banner.textContent="Game in progress";banner.style.background=COL[2];
    drawBoard($("board"),g,null);$("die").hidden=true;
    const m=$("msg");m.textContent=note||g.last;
    g.seats.forEach((seat,p)=>{
      if(seat)return;
      const b=document.createElement("button");b.className="btn";b.textContent="Take over "+NAME[p];b.style.background=COL[p];
      b.onclick=()=>send({do:"join",seat:p,name:$("name").value});m.append(" ",b);
    });
    return;
  }
  const mine=g.turn==me&&g.win===null&&!auto;
  const can=mine?movable(g):[],key=g.turn+":"+g.die;
  if(key!=turnKey){turnKey=key;sel=null;if(mine&&g.die)showRoll(g.die,COL[me])}
  if(wasMine===false&&mine)nudge();
  wasMine=mine;
  drawBoard($("board"),{...g,sel:mine&&sel!==null?sel+1:g.sel},me,choose);
  const who=!g.seats[g.turn]?"Bot":g.seats[g.turn].name+(isBot(g,g.turn)?"'s bot":"");
  banner.textContent=g.win!==null?(g.win==me?"You win! 🏆":NAME[g.win]+" wins! 🏆"):mine?"Your turn, "+g.seats[me].name:NAME[g.turn]+"'s turn ("+who+")";
  banner.style.background=COL[g.win!==null?g.win:g.turn];
  $("msg").textContent=note||(can.length?"You rolled "+g.die+". Tap a horse twice to move it.":g.last);
  const d=$("die");d.textContent=g.die?FACE[g.die]+" "+g.die:"Roll 🎲";d.style.background=COL[g.turn];d.disabled=!mine||!!g.die;
  // Choosing a horse: four squares where the die was. Tap once to choose, again to move.
  const box=$("picks");box.textContent="";box.hidden=!can.length;d.hidden=!!can.length||auto;
  for(let h=0;h<4;h++){
    const b=document.createElement("button"),ok=can.includes(h),chosen=ok&&sel===h,info=describe(mine?g:{...g,die:0},me,h);
    b.className="pick"+(chosen?" chosen":"");b.disabled=!ok;b.style.setProperty("--c",COL[me]);b.setAttribute("aria-pressed",chosen);
    const n=document.createElement("b"),w=document.createElement("span");n.textContent=h+1;
    w.textContent=chosen?"Tap again to move":info.what||info.where;
    b.append(n,w);b.onclick=()=>choose(h);box.append(b);
  }
}
let rollTimer;
function showRoll(die,colour){
  const e=$("rolled");e.textContent=die;e.style.background=colour;
  e.hidden=true;void e.offsetWidth;e.hidden=false;
  clearTimeout(rollTimer);rollTimer=setTimeout(()=>e.hidden=true,1600);
}
// Tell the player it's their turn. iPhones ignore vibrate, so the screen flashes too.
function nudge(){
  navigator.vibrate?.([150,80,150]);
  const m=document.querySelector(".phone");m.classList.remove("flash");void m.offsetWidth;m.classList.add("flash");
  if((loud||!canBuzz)&&ready())SOUNDS.turn();
}
function choose(h){
  if(!movable(g).includes(h))return;
  if(sel!==h){sel=h;pending=send({do:"select",horse:h});draw();return}
  sel=null;$("picks").hidden=true;
  pending=pending.then(()=>send({do:"move",horse:h}));
}
$("mode").onclick=()=>{pad=!pad;store.set("mode",pad?"pad":"board");draw()};
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>send({do:"taunt",kind:b.dataset.t}));
$("die").onclick=()=>{$("die").disabled=true;send({do:"roll"})};
$("start").onclick=()=>send({do:"start"});
const menus=[["gear","settings"],["emote","taunts"]];
const shut=()=>menus.forEach(([b,m])=>{$(m).hidden=true;$(b).setAttribute("aria-expanded","false")});
menus.forEach(([b,m])=>$(b).onclick=e=>{e.stopPropagation();const open=$(m).hidden;shut();$(m).hidden=!open;$(b).setAttribute("aria-expanded",open)});
// Close a menu after using it or tapping elsewhere (New game stays open for its second tap).
addEventListener("click",e=>{if(!e.target.closest("#again,#leave"))shut()});
$("auto").onclick=()=>send({do:"auto",on:true});
$("resume").onclick=()=>send({do:"auto",on:false});
let leaving=0;
$("leave").onclick=()=>{
  if(leaving){clearTimeout(leaving);leaving=0;$("leave").textContent="Leave game";shut();send({do:"leave"});return}
  $("leave").textContent="Tap again to leave for good";leaving=setTimeout(()=>{leaving=0;$("leave").textContent="Leave game"},3000);
};
$("tut").onclick=()=>{tut=0;draw()};
$("fwd").onclick=()=>{tut++;draw()};
$("back").onclick=()=>{tut--;draw()};
$("exit").onclick=()=>{tut=-1;draw()};
$("again").onclick=()=>{
  if(armed){clearTimeout(armed);armed=0;$("again").textContent="New game";send({do:"reset"});return}
  $("again").textContent="Tap again to restart for everyone";armed=setTimeout(()=>{armed=0;$("again").textContent="New game"},3000);
};
const call=connect(s=>{const j=JSON.stringify(s);if(j==seen)return;seen=j;play(s);g=s;note="";draw()},id);
