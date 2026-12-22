// Access: the QR code carries ?k=KEY. The key is kept in a cookie and checked against D1 on every request,
// so changing it in the settings table locks everyone out until they scan the new code.
// A TV with no key yet gets /pair, which a phone that already has access can approve.
const OPEN=/^\/(icon-\d+\.png|manifest\.webmanifest|theme\.css|pair|pair\.js|qr\.mjs|api\/pair)$/;
const SECURITY={"content-security-policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'","referrer-policy":"no-referrer","x-content-type-options":"nosniff"};
export const cookieFor=(key,url)=>`lh=${key}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${url.protocol=="https:"?"; Secure":""}`;
export async function onRequest({request,env,next,data}){
  const url=new URL(request.url);
  if(OPEN.test(url.pathname)){
    const out=await next(),res=new Response(out.body,out);
    for(const [k,v] of Object.entries(SECURITY))res.headers.set(k,v);
    return res;
  }
  const fail=text=>new Response("Setup problem: "+text,{status:500,headers:{"content-type":"text/plain;charset=utf-8"}});
  if(!env.DB)return fail("no database is connected. Add a D1 binding with the variable name DB, then deploy again.");
  let row;
  try{row=await env.DB.prepare("SELECT v FROM settings WHERE k='key'").first()}
  catch(e){return fail("the database did not answer. Run schema.sql in the D1 console. Detail: "+e.message)}
  if(!row)return fail("the database has no key. Run schema.sql in the D1 console.");
  const cookie=(request.headers.get("cookie")||"").match(/(?:^|;\s*)lh=([^;]+)/)?.[1];
  const given=url.searchParams.get("k");
  const key=(given===row.v?given:cookie===row.v?cookie:null);
  if(!key){
    if(url.pathname=="/tv")return Response.redirect(url.origin+"/pair",302);
    if(url.pathname.startsWith("/api/"))return Response.json({error:"Scan the QR code"},{status:401});
    return new Response('<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/theme.css"><h1 style="padding:30vh 20px">Scan the QR code</h1>',{status:401,headers:{"content-type":"text/html;charset=utf-8",...SECURITY}});
  }
  data.key=key;
  const out=await next(),res=new Response(out.body,out);
  for(const [k,v] of Object.entries(SECURITY))res.headers.set(k,v);
  res.headers.append("set-cookie",cookieFor(key,url));
  return res;
}
