import {COL,NAME,isBot} from "./game.js";
import {drawBoard} from "./board.js";
import {connect} from "./net.js";
import qrcode from "./qr.mjs";
import {play,enable} from "./sound.js";
const $=id=>document.getElementById(id);
let seen="";
$("sound").onclick=async()=>{await enable();$("sound").hidden=true};
connect(g=>{
  const j=JSON.stringify(g);if(j==seen)return;seen=j;
  play(g);
  drawBoard($("board"),g,null);
  const playing=g.phase=="play";
  $("title").textContent=g.win!==null?NAME[g.win]+" wins! 🏆":playing?NAME[g.turn]+"'s turn":"Little Horses";
  $("msg").textContent=!playing?"Scan, pick a colour, then press Start.":g.die&&!isBot(g,g.turn)?g.seats[g.turn].name+" rolled "+g.die:g.last;
  const box=$("seats");box.textContent="";
  NAME.forEach((n,p)=>{const d=document.createElement("div");d.className="seat"+(playing&&g.turn==p&&g.win===null?" now":"");d.style.background=COL[p];d.textContent=n+" · "+(g.seats[p]?.name||(playing?"Bot":"free"));box.appendChild(d)});
  $("qr").hidden=$("hint").hidden=playing;
});
const r=await fetch("/api/link");
if(r.ok){const q=qrcode(0,"M");q.addData((await r.json()).url);q.make();$("qr").innerHTML=q.createSvgTag({scalable:true,margin:0})}
