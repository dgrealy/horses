import {sq} from "./game.js";
// Game sounds for the TV, made with Web Audio so there are no files to load.
let ac,prev=null,on=false;
function note(f,start,len,type="square",vol=.12,to=f){
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+start;
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len);
}
const clop=(n,at=0)=>{for(let i=0;i<n;i++)note(i%2?330:420,at+i*.13,.07,"triangle",.3,120)};
// A voice-like tone: pitch glides through the given points, with vibrato, through a filter.
function voice(points,start,len,{wobble=0,rate=0,cut=1200,vol=.2}={}){
  const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+start;
  o.type="sawtooth";f.type="lowpass";f.frequency.value=cut;f.Q.value=6;
  points.forEach((hz,i)=>o.frequency[i?"linearRampToValueAtTime":"setValueAtTime"](hz,t+len*i/(points.length-1)));
  if(wobble){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=rate;d.gain.value=wobble;l.connect(d).connect(o.frequency);l.start(t);l.stop(t+len)}
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.05);g.gain.setValueAtTime(vol,t+len*.7);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(f).connect(g).connect(ac.destination);o.start(t);o.stop(t+len);
}
export const SOUNDS={
  dice:()=>{for(let i=0;i<7;i++)note(200+Math.random()*500,i*.05,.035,"square",.07)},
  six:()=>[523,659,784,1047].forEach((f,i)=>note(f,.4+i*.09,.16)),
  step:()=>clop(4),
  out:()=>{[392,523,659].forEach((f,i)=>note(f,i*.1,.14));clop(2,.35)},
  // da-da-da-daaa, then "ooh"
  capture:()=>{[392,392,392].forEach((f,i)=>note(f,i*.14,.11,"square",.14));note(311,.42,.55,"square",.16);voice([230,340,200],1.05,.9,{cut:650,vol:.3})},
  // a neigh, for galloping past another horse
  neigh:()=>voice([700,1150,900,620,330],0,1.1,{wobble:90,rate:13,cut:2600,vol:.16}),
  laugh:()=>[0,1,2,3,4].forEach(i=>voice([520-i*35,400-i*30],i*.17,.13,{cut:1800,vol:.22})),
  nooo:()=>voice([420,400,230],0,1.2,{wobble:8,rate:6,cut:800,vol:.3}),
  turn:()=>[660,880].forEach((f,i)=>note(f,i*.16,.35,"sine",.14)),
  home:()=>[659,784,988,1319].forEach((f,i)=>note(f,i*.11,.22,"triangle",.25)),
  win:()=>[523,523,523,659,784,659,784,1047].forEach((f,i)=>note(f,i*.17,i==7?.9:.15,"square",.14))
};
// Did the horse that moved jump over another colour's horse?
function passed(a,b){
  return b.pos.some((horses,p)=>horses.some((s,h)=>{
    const was=a.pos[p][h];if(was<0||s<=was)return false;
    for(let step=was+1;step<Math.min(s,51);step++)
      if(a.pos.some((other,q)=>q!=p&&other.some(x=>x>=0&&x<=50&&sq(q,x)==sq(p,step))))return true;
    return false;
  }));
}
// Work out what happened by comparing two snapshots of the game.
export function events(a,b){
  if(!a||a.phase!="play"||b.phase!="play")return[];
  const out=[];
  if(b.taunt&&b.taunt.time!==a.taunt?.time)out.push(b.taunt.kind);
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
  if(moved=="step"||moved=="home"){if(passed(a,b))out.push("neigh")}
  return out;
}
export function play(game){
  const list=events(prev,game);prev=game;
  if(on&&ac?.state=="running")list.forEach(n=>SOUNDS[n]());
}
// Browsers only allow audio after a tap or key press, so unlock() may have to wait for one.
export function unlock(){ac??=new (window.AudioContext||window.webkitAudioContext)();return ac.resume()}
export const ready=()=>ac?.state=="running";
export const audible=()=>on&&ac?.state=="running";
export function setSound(value){on=value;if(on)unlock()}
