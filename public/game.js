// Rules, shared by the phones, the TV and the server.
export const COL=["#c0392b","#2471a3","#1e8449","#946009"], NAME=["Red","Blue","Green","Yellow"];
export const TRACK=[];
const run=(r,c,dr,dc,n)=>{for(let i=0;i<n;i++)TRACK.push([r+dr*i,c+dc*i])};
run(6,1,0,1,5);run(5,6,-1,0,6);run(0,7,0,1,1);run(0,8,1,0,6);run(6,9,0,1,6);run(7,14,1,0,1);run(8,14,0,-1,6);run(9,8,1,0,6);run(14,7,0,-1,1);run(14,6,-1,0,6);run(8,5,0,-1,6);run(7,0,-1,0,1);run(6,0,0,1,1);
export const HOME=[i=>[7,i],i=>[i,7],i=>[7,14-i],i=>[14-i,7]], YARD=[[0,0],[0,9],[9,9],[9,0]], SPOT=[[1,1],[1,4],[4,1],[4,4]];
export const sq=(p,s)=>(s+p*13)%52;
export const lobby=()=>({phase:"lobby",seats:[null,null,null,null],pos:[0,1,2,3].map(()=>[-1,-1,-1,-1]),turn:0,die:0,win:null,last:""});
// A seat is played by a bot when empty, or while its owner has asked for one.
export const isBot=(g,p)=>!g.seats[p]||!!g.seats[p].auto;
export function target(g,p,h){
  const s=g.pos[p][h];
  if(s<0)return g.die==6&&!g.pos[p].includes(0)?0:null;
  const t=s+g.die;
  return t>55||g.pos[p].includes(t)?null:t;
}
export const movable=g=>g.die&&g.win===null?[0,1,2,3].filter(h=>target(g,g.turn,h)!==null):[];
export function next(g){delete g.sel;if(g.die!=6)g.turn=(g.turn+1)%4;g.die=0}
export function roll(g,die){
  if(g.die||g.win!==null)return false;
  g.die=die;
  if(!movable(g).length)g.last=NAME[g.turn]+" rolled "+die+": no move.";
  return true;
}
export function move(g,h){
  if(!movable(g).includes(h))return false;
  const p=g.turn,d=g.die,out=g.pos[p][h]<0,t=target(g,p,h);let note="";
  delete g.sel;
  g.pos[p][h]=t;
  if(t<=50)for(let q=0;q<4;q++)if(q!=p)g.pos[q].forEach((s,i)=>{if(s>=0&&s<=50&&sq(q,s)==sq(p,t)){g.pos[q][i]=-1;note=" "+NAME[q]+" is sent back to the stable!"}});
  g.last=NAME[p]+" rolled "+d+(out?" and brought a horse out.":" and moved a horse.")+note;
  if(g.pos[p].every(s=>s>=52)){g.win=p;g.die=0}else next(g);
  return true;
}
// Plain words for the horse buttons.
export function describe(g,p,h){
  const s=g.pos[p][h],t=g.die?target(g,p,h):null;
  const where=s<0?"In the stable":s>=52?"On the finish squares":s>50?"In your lane":(51-s)+" squares to your lane";
  if(t===null)return{where,what:g.die?"Can't move":""};
  let what=s<0?"Comes out":"Moves "+g.die;
  if(t<=50)for(let q=0;q<4;q++)if(q!=p&&g.pos[q].some(x=>x>=0&&x<=50&&sq(q,x)==sq(p,t)))what="Sends "+(g.seats[q]?.name||NAME[q])+" home!";
  return{where,what};
}
// Bots look only at this move: win, capture, come out, get to safety, else lead horse.
export function pick(g){
  const p=g.turn;
  const score=h=>{
    const s=g.pos[p][h],t=target(g,p,h);
    if([0,1,2,3].every(i=>(i==h?t:g.pos[p][i])>=52))return 1000;
    if(t<=50&&[0,1,2,3].some(q=>q!=p&&g.pos[q].some(x=>x>=0&&x<=50&&sq(q,x)==sq(p,t))))return 500;
    if(s<0)return 400;
    if(s<=50&&t>50)return 300;
    if(s<=50)return 100+s;
    return t>=52&&s<52?200:10;
  };
  return movable(g).reduce((a,b)=>score(b)>score(a)?b:a);
}
// What happens by itself after a pause: bot turns and passing when stuck. Returns true if it changed.
export function tick(g,age,die){
  if(g.phase!="play"||g.win!==null)return false;
  if(g.die&&!movable(g).length){if(age<1800)return false;next(g);return true}
  if(!isBot(g,g.turn))return false;
  if(age<(g.die?900:1200))return false;
  return g.die?move(g,pick(g)):roll(g,die);
}
