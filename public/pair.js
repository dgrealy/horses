import qrcode from "./qr.mjs";
const $=id=>document.getElementById(id);
async function start(){
  try{
    const {code,secret}=await (await fetch("/api/pair",{method:"POST"})).json();
    $("code").textContent=code;
    const q=qrcode(0,"M");q.addData(location.origin+"/approve?c="+code);q.make();$("qr").innerHTML=q.createSvgTag({scalable:true,margin:0});
    const wait=async()=>{
      try{
        const d=await (await fetch("/api/pair?code="+code+"&secret="+secret,{cache:"no-store"})).json();
        if(d.ok){location.replace("/tv");return}
        if(d.expired){start();return}
      }catch{}
      setTimeout(wait,2000);
    };
    wait();
  }catch{setTimeout(start,5000)}
}
start();
