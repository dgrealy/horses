// Unauthenticated: a TV asks for a code, then waits for a phone to approve it.
// Requests live in the settings table for 10 minutes, so no new table is needed.
import {cookieFor} from "../_middleware.js";
const TTL=600000,ABC="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const random=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>ABC[b%ABC.length]).join("");
const json=(d,init={})=>Response.json(d,{...init,headers:{"cache-control":"no-store",...init.headers}});
export async function onRequestPost({env}){
  const code=random(5),secret=random(32),now=Date.now();
  // Drop expired requests and keep only the few newest.
  await env.DB.prepare("DELETE FROM settings WHERE k LIKE 'pair:%' AND (CAST(json_extract(v,'$.at') AS INTEGER)<? OR k NOT IN (SELECT k FROM settings WHERE k LIKE 'pair:%' ORDER BY json_extract(v,'$.at') DESC LIMIT 9))").bind(now-TTL).run();
  await env.DB.prepare("INSERT INTO settings VALUES (?,?)").bind("pair:"+code,JSON.stringify({secret,at:now,ok:false})).run();
  return json({code,secret});
}
export async function onRequestGet({request,env}){
  const url=new URL(request.url),k="pair:"+url.searchParams.get("code");
  const row=await env.DB.prepare("SELECT v FROM settings WHERE k=?").bind(k).first();
  const p=row&&JSON.parse(row.v);
  if(!p||p.secret!==url.searchParams.get("secret")||Date.now()-p.at>TTL)return json({expired:true});
  if(!p.ok)return json({waiting:true});
  await env.DB.prepare("DELETE FROM settings WHERE k=?").bind(k).run();
  const key=(await env.DB.prepare("SELECT v FROM settings WHERE k='key'").first()).v;
  return json({ok:true},{headers:{"set-cookie":cookieFor(key,url)}});
}
