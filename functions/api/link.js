export const onRequestGet=({request,data})=>Response.json({url:new URL(request.url).origin+"/?k="+encodeURIComponent(data.key)},{headers:{"cache-control":"no-store"}});
