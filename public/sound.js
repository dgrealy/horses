import {sq} from "./game.js";
// Game sounds for the TV, made with Web Audio so there are no files to load.
let ac,prev=null,on=false;
// Everything goes through one gentle low-pass filter to take the edge off.
let master;
function out(){
  if(!master){master=ac.createBiquadFilter();master.type="lowpass";master.frequency.value=3200;master.connect(ac.destination)}
  return master;
}
function envelope(start,attack,len,vol){
  const g=ac.createGain(),t=ac.currentTime+start;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  g.connect(out());return g;
}
function tone(f,start,len,vol,attack=.008,type="sine",to=f){
  const o=ac.createOscillator(),t=ac.currentTime+start;
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  o.connect(envelope(start,attack,len,vol));o.start(t);o.stop(t+len);
}
// A soft wooden mallet, like a marimba.
const mallet=(f,start,len=.4,vol=.12)=>{tone(f,start,len,vol);tone(f*4,start,len*.2,vol*.15)};
const tune=(notes,gap,len,vol,from=0)=>notes.forEach((f,i)=>mallet(f,from+i*gap,len,vol));
const knock=(f,start,vol=.16)=>tone(f,start,.07,vol,.003,"triangle",f*.6);
const clop=(n,at=0)=>{for(let i=0;i<n;i++)knock(i%2?390:520,at+i*.15)};
// A softly voiced glide with optional vibrato, for the horse and the taunts.
function voice(points,start,len,{wobble=0,rate=0,vol=.08}={}){
  const o=ac.createOscillator(),t=ac.currentTime+start;
  o.type="triangle";
  points.forEach((hz,i)=>o.frequency[i?"linearRampToValueAtTime":"setValueAtTime"](hz,t+len*i/(points.length-1)));
  if(wobble){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=rate;d.gain.value=wobble;l.connect(d).connect(o.frequency);l.start(t);l.stop(t+len)}
  o.connect(envelope(start,.08,len,vol));o.start(t);o.stop(t+len);
}
export const SOUNDS={
  dice:()=>[0,.06,.13,.21,.3].forEach((t,i)=>knock(600+Math.random()*250,t,.1-i*.01)),
  six:()=>tune([523,659,784],.1,.6,.09,.4),
  step:()=>clop(4),
  out:()=>tune([392,523,659],.11,.45,.1),
  // a soft falling "da-da-da-daa"
  capture:()=>{tune([392,392,392],.14,.22,.11);mallet(311,.42,.8,.13)},
  neigh:()=>voice([620,880,740,560,400],0,.8,{wobble:35,rate:11,vol:.06}),
  laugh:()=>[0,1,2].forEach(i=>voice([520-i*50,430-i*50],i*.2,.17)),
  nooo:()=>voice([370,350,247],0,.9,{wobble:4,rate:5}),
  home:()=>tune([659,784,988,1319],.12,.6,.09),
  turn:()=>tune([659,880],.18,.6,.1),
  win:()=>{tune([523,659,784,1047],.16,.6,.11);[523,659,784].forEach(f=>tone(f,.7,1.4,.05,.1))}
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
