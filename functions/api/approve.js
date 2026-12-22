// Behind the middleware: only a phone that already has the key gets here.
export async function onRequestPost({request,env}){
  if(request.headers.get("origin")!==new URL(request.url).origin)return new Response(null,{status:403});
  let b;try{b=await request.json()}catch{return new Response(null,{status:400})}
  const r=await env.DB.prepare("UPDATE settings SET v=json_set(v,'$.ok',json('true')) WHERE k=? AND CAST(json_extract(v,'$.at') AS INTEGER)>?").bind("pair:"+String(b?.code),Date.now()-600000).run();
  return Response.json({ok:r.meta.changes==1});
}
