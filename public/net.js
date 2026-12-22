// Poll the server once a second; the server owns the dice and the game.
export function connect(onState,player){
  let v=-1,busy=false;
  const apply=d=>{if(d.v>=v){v=d.v;onState(d.game)}};
  async function call(body){
    const r=await fetch("/api/game",body?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store",headers:player?{"x-player":player}:{}});
    if(r.status==401){location.reload();return}
    const d=await r.json();if(d.game)apply(d);return d;
  }
  async function poll(){
    if(!document.hidden&&!busy){busy=true;try{await call()}catch{}busy=false}
    setTimeout(poll,1000);
  }
  poll();
  return call;
}
