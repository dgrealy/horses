const $=id=>document.getElementById(id),code=new URLSearchParams(location.search).get("c")||"";
$("code").textContent=code;
$("ok").onclick=async()=>{
  $("ok").disabled=true;
  try{
    const d=await (await fetch("/api/approve",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code})})).json();
    $("msg").textContent=d.ok?"Done. Look at the TV.":"That code has expired. Reload the TV page.";
  }catch{$("msg").textContent="That didn't work. Try again.";$("ok").disabled=false}
};
