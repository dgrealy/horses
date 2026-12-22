// Game sounds for the TV, made with Web Audio so there are no files to load.
let ac,prev=null,on=false;
function note(f,start,len,type="square",vol=.12,to=f){
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+start;
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len);
}
const clop=(n,at=0)=>{for(let i=0;i<n;i++)note(i%2?330:420,at+i*.13,.07,"triangle",.3,120)};
export const SOUNDS={
  dice:()=>{for(let i=0;i<7;i++)note(200+Math.random()*500,i*.05,.035,"square",.07)},
  six:()=>[523,659,784,1047].forEach((f,i)=>note(f,.4+i*.09,.16)),
  step:()=>clop(4),
  out:()=>{[392,523,659].forEach((f,i)=>note(f,i*.1,.14));clop(2,.35)},
  capture:()=>{note(900,0,.5,"sawtooth",.15,300);note(700,.15,.6,"sawtooth",.12,110)},
  home:()=>[659,784,988,1319].forEach((f,i)=>note(f,i*.11,.22,"triangle",.25)),
  win:()=>[523,523,523,659,784,659,784,1047].forEach((f,i)=>note(f,i*.17,i==7?.9:.15,"square",.14))
};
// Work out what happened by comparing two snapshots of the game.
export function events(a,b){
  if(!a||a.phase!="play"||b.phase!="play")return[];
  const out=[];
  if(b.die&&(b.die!=a.die||b.turn!=a.turn)){out.push("dice");if(b.die==6)out.push("six")}
  if(b.win!==null&&a.win===null)return[...out,"win"];
  let moved=null;
  b.pos.forEach((horses,q)=>horses.forEach((s,h)=>{
    const was=a.pos[q][h];if(s===was)return;
    const what=s<0?"capture":was<0?"out":s>=52&&was<52?"home":"step";
    const rank=["step","out","home","capture"];
    if(!moved||rank.indexOf(what)>rank.indexOf(moved))moved=what;
  }));
  if(moved)out.push(moved);
  return out;
}
export function play(game){
  const list=events(prev,game);prev=game;
  if(on&&ac?.state=="running")list.forEach(n=>SOUNDS[n]());
}
// Browsers only allow audio after a tap or key press, so unlock() may have to wait for one.
export function unlock(){ac??=new (window.AudioContext||window.webkitAudioContext)();return ac.resume()}
export const audible=()=>on&&ac?.state=="running";
export function setSound(value){on=value;if(on)unlock()}
