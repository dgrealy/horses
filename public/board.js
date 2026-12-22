import {COL,NAME,TRACK,HOME,YARD,SPOT,sq,movable} from "./game.js";
export function drawBoard(el,g,me,onMove,glow){
  el.textContent="";
  const cell=(r,c,bg,size=1,cls="c")=>{const d=document.createElement("div");d.className=cls;d.style.gridRow=(r+1)+"/span "+size;d.style.gridColumn=(c+1)+"/span "+size;if(bg)d.style.background=bg;el.appendChild(d);return d};
  YARD.forEach(([r,c],q)=>cell(r,c,COL[q]+"66",6,"y"));
  const track=TRACK.map(([r,c],i)=>cell(r,c,i%13==0?COL[i/13]:null));
  const home=[0,1,2,3].map(q=>[1,2,3,4,5].map(i=>cell(...HOME[q](i),i>=2?COL[q]:COL[q]+"99")));
  cell(6,6,"#5b3a22",3).textContent="🏁";
  const yards=YARD.map(([r,c],q)=>SPOT.map(([y,x])=>cell(r+y,c+x,"#f3ead3")));
  const can=me===g.turn?movable(g):[];
  g.pos.forEach((horses,q)=>horses.forEach((s,h)=>{
    const where=s<0?yards[q][h]:s<=50?track[sq(q,s)]:home[q][s-51];
    const e=document.createElement(onMove?"button":"span");e.className="h";e.style.background=COL[q];e.textContent="♞";
    e.setAttribute("aria-label",NAME[q]+" horse "+(h+1));
    if((q===me&&can.includes(h))||glow?.some(([a,b])=>a==q&&b==h)){e.classList.add("go");if(onMove)e.onclick=()=>onMove(h)}
    where.appendChild(e);
  }));
}
