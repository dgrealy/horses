import {lobby,roll,move,tick,movable} from "../../public/game.js";
const die=()=>{const a=new Uint8Array(1);do crypto.getRandomValues(a);while(a[0]>=252);return 1+a[0]%6};
const load=async db=>{const r=await db.prepare("SELECT state,v,at FROM game WHERE id=1").first();return{g:JSON.parse(r.state),v:r.v,at:r.at}};
// Only write if nobody else got there first.
// `at` times the bots, so picking a horse or taunting passes the old value to leave it alone.
const save=async(db,g,v,at=Date.now())=>(await db.prepare("UPDATE game SET state=?,v=v+1,at=? WHERE id=1 AND v=?").bind(JSON.stringify(g),at,v).run()).meta.changes==1;
const reply=(g,v,error)=>Response.json({v,error,game:g},{headers:{"cache-control":"no-store"}});
// Never send other players' ids to a phone.
const hide=(g,me)=>({...g,seats:g.seats.map(s=>s&&{name:s.name,auto:s.auto,id:s.id===me?me:""})});

export async function onRequestGet({request,env}){
  let {g,v,at}=await load(env.DB);
  if(tick(g,Date.now()-at,die())){if(await save(env.DB,g,v))v++;else ({g,v}=await load(env.DB))}
  return reply(hide(g,request.headers.get("x-player")),v);
}
export async function onRequestPost({request,env}){
  if(request.headers.get("origin")&&request.headers.get("origin")!==new URL(request.url).origin)return new Response(null,{status:403});
  let b;try{b=await request.json()}catch{return new Response(null,{status:400})}
  const id=typeof b?.id=="string"&&/^[\w-]{8,64}$/.test(b.id)?b.id:null;
  if(!id)return new Response(null,{status:400});
  for(let attempt=0;attempt<3;attempt++){
    let {g,v,at}=await load(env.DB),error,keep;
    const me=g.seats.findIndex(s=>s&&s.id===id);
    if(b.do=="join"&&[0,1,2,3].includes(b.seat)){
      const name=String(b.name||"").trim().slice(0,12)||"Player",s=g.seats[b.seat];
      if(s&&s.id!==id&&s.name!==name)error=s.name+" has that colour.";
      else if(g.phase=="play"&&me>=0&&me!=b.seat)error="You already have a colour.";
      else{if(me>=0)g.seats[me]=null;g.seats[b.seat]={id,name}}
    }else if(b.do=="start"&&g.phase=="lobby"&&me>=0)g.phase="play";
    else if(b.do=="auto"&&g.phase=="play"&&me>=0)g.seats[me].auto=!!b.on;
    else if(b.do=="leave"&&g.phase=="play"&&me>=0)g.seats[me]=null;
    else if(b.do=="reset"&&me>=0){const seats=g.seats;g=lobby();g.seats=seats}
    else if(b.do=="roll"&&g.phase=="play"&&me===g.turn&&!g.seats[me].auto)roll(g,die());
    else if(b.do=="move"&&g.phase=="play"&&me===g.turn&&!g.seats[me].auto)move(g,b.horse);
    else if(b.do=="select"&&g.phase=="play"&&me===g.turn&&!g.seats[me].auto&&movable(g).includes(b.horse)){g.sel=b.horse+1;keep=at}
    else if(b.do=="taunt"&&g.phase=="play"&&me>=0&&["laugh","neigh","nooo"].includes(b.kind)){
      if(Date.now()-(g.taunt?.time||0)<2000)return reply(hide(g,id),v);
      g.taunt={seat:me,kind:b.kind,time:Date.now()};keep=at;
    }
    else error="Not now.";
    if(error)return reply(hide(g,id),v,error);
    if(await save(env.DB,g,v,keep))return reply(hide(g,id),v+1);
  }
  return new Response(null,{status:409});
}
