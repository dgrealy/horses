import {sq} from "./game.js";
// Game sounds for the TV, made with Web Audio so there are no files to load.
let ac,prev=null,on=false;
// A little cartoon sound kit: everything is made here, so there are no files to load.
let master,hiss;
function out(){
  if(!master){master=ac.createDynamicsCompressor();master.threshold.value=-16;master.ratio.value=5;master.connect(ac.destination)}
  return master;
}
function envelope(start,attack,len,vol,to=out()){
  const g=ac.createGain(),t=ac.currentTime+start;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  g.connect(to);return g;
}
// One pitched sound whose pitch can slide through several points and wobble.
function tone(points,start,len,{vol=.12,type="sine",attack=.01,wobble=0,rate=0,filter}={}){
  const o=ac.createOscillator(),t=ac.currentTime+start,p=[].concat(points);
  o.type=type;
  p.forEach((hz,i)=>i?o.frequency.exponentialRampToValueAtTime(hz,t+len*i/(p.length-1)):o.frequency.setValueAtTime(hz,t));
  if(wobble){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=rate;d.gain.value=wobble;l.connect(d).connect(o.frequency);l.start(t);l.stop(t+len)}
  let to=out();
  if(filter){to=ac.createBiquadFilter();to.type="lowpass";to.Q.value=filter[2]??6;to.frequency.setValueAtTime(filter[0],t);to.frequency.exponentialRampToValueAtTime(filter[1],t+len);to.connect(out())}
  o.connect(envelope(start,attack,len,vol,to));o.start(t);o.stop(t+len);
}
// A burst of filtered noise: hooves, dice, claps and cheering.
function noise(start,len,hz,{q=1,vol=.2,attack=.003,to=hz}={}){
  if(!hiss){hiss=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),t=ac.currentTime+start;
  n.buffer=hiss;f.type="bandpass";f.Q.value=q;f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
  n.connect(f).connect(envelope(start,attack,len,vol));n.start(t,Math.random());n.stop(t+len);
}
const bell=(f,start,len=.7,vol=.09)=>{tone(f,start,len,{vol});tone(f*2.76,start,len*.4,{vol:vol*.3})};
const brass=(f,start,len,vol=.08)=>[1,1.006].forEach(d=>tone(f*d,start,len,{vol,type:"sawtooth",attack:.025,filter:[900,2600,1]}));
const coconut=(start,hz,vol=.5)=>{noise(start,.07,hz,{q:9,vol});tone([hz,hz*.7],start,.06,{vol:vol*.2})};
const gallop=(at,bars)=>{for(let b=0;b<bars;b++)[0,.09,.18].forEach((t,i)=>coconut(at+b*.34+t,[850,700,1100][i]))};
const cheer=(at,len=1.6)=>{noise(at,len,900,{q:.7,vol:.09,attack:len*.35,to:1500});for(let i=0;i<22;i++)noise(at+Math.random()*len*.8,.04,1400+Math.random()*1400,{q:2,vol:.12})};
export const SOUNDS={
  // shaken in a cup, then two bounces
  dice:()=>{for(let i=0;i<8;i++)noise(i*.045,.04,1800+Math.random()*2200,{q:4,vol:.2});coconut(.42,1400,.4);coconut(.52,1700,.25)},
  // slide whistle up and a sprinkle of bells
  six:()=>{tone([500,1500],.5,.35,{vol:.13,wobble:18,rate:9});[1047,1319,1568,2093].forEach((f,i)=>bell(f,.85+i*.07,.5,.07))},
  step:()=>gallop(0,2),
  // a bugle, then off it trots
  out:()=>{[[392,0,.13],[523,.13,.13],[659,.26,.13],[784,.39,.4]].forEach(([f,t,l])=>brass(f,t,l));gallop(.8,2)},
  // boing, then a slide whistle tumbling home
  capture:()=>{tone([180,620,240,480,300],0,.5,{vol:.2,type:"triangle"});tone([1400,260],.5,.7,{vol:.14,wobble:25,rate:12})},
  neigh:()=>{tone([750,1350,1100,800,420],0,1,{vol:.13,type:"sawtooth",wobble:110,rate:14,attack:.06,filter:[2800,1200,5]});noise(1.05,.25,700,{q:.8,vol:.12})},
  laugh:()=>[0,1,2,3,4].forEach(i=>tone([620-i*45,460-i*40],i*.15,.12,{vol:.14,type:"sawtooth",filter:[1500,700,7]})),
  // the sad trombone
  nooo:()=>[[311,0,.3],[294,.34,.3],[277,.68,.3],[262,1.02,.8]].forEach(([f,t,l],i)=>tone([f,f*.97],t,l,{vol:.14,type:"sawtooth",attack:.04,wobble:i==3?8:0,rate:6,filter:[500,1300,3]})),
  home:()=>{[784,988,1175,1568].forEach((f,i)=>bell(f,i*.09,.9));cheer(.3)},
  turn:()=>{bell(1047,0,.35,.1);bell(1568,.13,.55,.1)},
  win:()=>{[[523,0,.14],[523,.16,.14],[523,.32,.14],[659,.48,.4],[587,.9,.14],[659,1.06,.14],[784,1.22,1]].forEach(([f,t,l])=>{brass(f,t,l);brass(f/2,t,l,.05)});gallop(0,4);cheer(1.2,1.7)}
};
// Cheery words from the TV, spoken by the browser's own voice where it has one.
const WORDS={
  out:["Giddy up!","And they're off!","Away you go!"],
  six:["Lucky six!","Ooh, go again!"],
  capture:["Cheeky!","Oh no, back to the stable!","Don't worry, you'll get them back!"],
  home:["Safe and sound!","Beautiful riding!"],
  win:["What a champion!","Well ridden, everyone!"]
};
function say(list){
  const key=["win","home","capture","six","out"].find(k=>list.includes(k)),voice=window.speechSynthesis;
  if(!key||!voice)return;
  const u=new SpeechSynthesisUtterance(WORDS[key][Math.random()*WORDS[key].length|0]);
  u.pitch=1.3;u.rate=1.05;voice.cancel();setTimeout(()=>voice.speak(u),key=="six"?1300:900);
}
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
export function play(game,{words=false}={}){
  const list=events(prev,game);prev=game;
  if(on&&ac?.state=="running"){list.forEach(n=>SOUNDS[n]());if(words)say(list)}
}
// Browsers only allow audio after a tap or key press, so unlock() may have to wait for one.
export function unlock(){ac??=new (window.AudioContext||window.webkitAudioContext)();return ac.resume()}
export const ready=()=>ac?.state=="running";
export const audible=()=>on&&ac?.state=="running";
export function setSound(value){on=value;if(on)unlock()}
