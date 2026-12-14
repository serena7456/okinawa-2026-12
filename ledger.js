{
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CATS=["餐飲","交通","住宿","購物","門票體驗","其他"];
const DATES=["12/18","12/19","12/20","12/21"];
const PN={p1:"辰",p2:"凱"};
const KEY="okinawa-2026-12-ledger";
let rows=[],rate=0.2,editId=null,lastDel=null,canStore=true;
const yen=n=>"¥ "+Math.round(n).toLocaleString("ja-JP");
const ntd=n=>"NT$ "+Math.round(n).toLocaleString("zh-TW");
const stat=t=>{$("lstat").textContent=t};
const toT=r=>r.cur==="TWD"?r.amount:r.amount*rate;
const fmt=r=>r.cur==="TWD"?ntd(r.amount):yen(r.amount);
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(s){rows=Array.isArray(s.rows)?s.rows.map(r=>({...r,amount:Number(r.amount)||0})):[];if(Number(s.rate)>0)rate=Number(s.rate)}}catch(e){canStore=false}}
function save(){try{localStorage.setItem(KEY,JSON.stringify({rows,rate}));return true}catch(e){canStore=false;stat("這個瀏覽器不能儲存資料，關掉頁面後記錄會不見，記得先匯出。");return false}}
function today(){const d=new Date(),k=(d.getMonth()+1)+"/"+d.getDate();if(DATES.includes(k))$("fdate").value=k}
function render(){
 const tot=rows.reduce((a,r)=>a+toT(r),0);
 $("tot").textContent=ntd(tot);
 $("twd").textContent="約 "+yen(rate?tot/rate:0)+"，共 "+rows.length+" 筆（日幣依匯率換算成台幣）";
 const max=Math.max(1,...CATS.map(c=>rows.filter(r=>r.cat===c).reduce((a,r)=>a+toT(r),0)));
 $("cats").innerHTML=CATS.map(c=>{const s=rows.filter(r=>r.cat===c).reduce((a,r)=>a+toT(r),0);return s?`<div class="bar"><span>${c}</span><i style="width:${(s/max*100).toFixed(1)}%"></i><b>${ntd(s)}</b></div>`:""}).join("");
 let bal=0;
 rows.forEach(r=>{if(r.split==="half"){bal+= r.payer==="p1"?toT(r)/2:-toT(r)/2}});
 const paid1=rows.filter(r=>r.payer==="p1").reduce((a,r)=>a+toT(r),0),paid2=tot-paid1;
 $("settle").textContent=!rows.length?"還沒有花費":(Math.abs(bal)<1?"兩個人剛好打平":(bal>0?`凱要給辰 ${ntd(bal)}`:`辰要給凱 ${ntd(-bal)}`))+`。辰付了 ${ntd(paid1)}，凱付了 ${ntd(paid2)}。`;
 if(!rows.length){$("ents").innerHTML='<li class="empty">還沒記任何一筆，從左邊開始記。</li>';return}
 const sorted=[...rows].sort((a,b)=>DATES.indexOf(a.date)-DATES.indexOf(b.date)||a.ts-b.ts);
 let h="",cur="";
 sorted.forEach(r=>{if(r.date!==cur){cur=r.date;const ds=rows.filter(x=>x.date===cur).reduce((a,x)=>a+toT(x),0);h+=`<li class="dh">${esc(cur)}｜${ntd(ds)}</li>`}
 h+=`<li class="e"><div><div class="nm">${esc(r.name)}</div><div class="mt">${esc(r.cat)}．${PN[r.payer]||""}付．${r.split==="half"?"平分":"自己的"}${r.note?"．"+esc(r.note):""}</div></div><div class="am">${fmt(r)}</div><div style="display:flex;gap:6px"><button class="ghost" data-ed="${esc(r.id)}" type="button">改</button><button class="ghost" data-del="${esc(r.id)}" type="button">刪</button></div></li>`});
 $("ents").innerHTML=h;
}
function resetForm(){editId=null;$("addf").reset();$("fsave").textContent="新增";$("ftitle").textContent="記一筆";$("fcancel").hidden=true;today()}
$("fcancel").addEventListener("click",resetForm);
$("addf").addEventListener("submit",e=>{
 e.preventDefault();
 const amt=Math.round(Number($("famt").value));
 const name=$("fname").value.trim();
 if(!name||!(amt>0)){stat("請填項目和金額。");return}
 const id=editId||("e"+Date.now()+Math.random().toString(36).slice(2,6));
 const old=rows.find(r=>r.id===id);
 const doc={id,date:$("fdate").value,cat:$("fcat").value,name,amount:amt,cur:$("fcur").value,payer:$("fpay").value,split:$("fsplit").value,note:$("fnote").value.trim(),ts:old?old.ts:Date.now()};
 rows=old?rows.map(r=>r.id===id?doc:r):[...rows,doc];
 const wasEdit=!!editId;
 render();
 if(save())stat(wasEdit?"已更新。":"已記下，存在這支手機上。");
 resetForm();$("fname").focus();
});
$("ents").addEventListener("click",e=>{
 const ed=e.target.closest("[data-ed]"),dl=e.target.closest("[data-del]");
 if(ed){const r=rows.find(x=>x.id===ed.dataset.ed);if(!r)return;editId=r.id;$("fdate").value=r.date;$("fcat").value=r.cat;$("fname").value=r.name;$("famt").value=r.amount;$("fcur").value=r.cur==="TWD"?"TWD":"JPY";$("fpay").value=r.payer;$("fsplit").value=r.split;$("fnote").value=r.note||"";$("fsave").textContent="儲存修改";$("ftitle").textContent="修改這一筆";$("fcancel").hidden=false;$("addf").scrollIntoView({block:"center"});$("fname").focus()}
 if(dl){const r=rows.find(x=>x.id===dl.dataset.del);if(!r)return;rows=rows.filter(x=>x.id!==r.id);lastDel=r;$("undo").hidden=false;render();if(save())stat("已刪除「"+r.name+"」。")}
});
$("undo").addEventListener("click",()=>{if(!lastDel)return;rows=[...rows,lastDel];lastDel=null;$("undo").hidden=true;render();if(save())stat("已復原。")});
$("rate").addEventListener("input",()=>{const v=Number($("rate").value);if(v>0){rate=v;render();save()}});
function download(name,blob){const u=URL.createObjectURL(blob);const a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
$("xbtn").addEventListener("click",()=>{
 if(!rows.length){stat("還沒有資料可以匯出。");return}
 const sorted=[...rows].sort((a,b)=>DATES.indexOf(a.date)-DATES.indexOf(b.date)||a.ts-b.ts);
 const detail=sorted.map(r=>({"日期":"2026/"+r.date,"分類":r.cat,"項目":r.name,"幣別":r.cur==="TWD"?"台幣":"日幣","金額":r.amount,"換算新台幣":Math.round(toT(r)),"付款人":PN[r.payer],"分帳":r.split==="half"?"平分":"自己的","備註":r.note||""}));
 const tot=rows.reduce((a,r)=>a+toT(r),0);
 const sum=[...CATS.map(c=>{const s=rows.filter(r=>r.cat===c).reduce((a,r)=>a+toT(r),0);return{"類別":c,"新台幣":Math.round(s),"約日幣":Math.round(s/rate)}}),...DATES.map(d=>{const s=rows.filter(r=>r.date===d).reduce((a,r)=>a+toT(r),0);return{"類別":"2026/"+d,"新台幣":Math.round(s),"約日幣":Math.round(s/rate)}}),{"類別":"總計","新台幣":Math.round(tot),"約日幣":Math.round(tot/rate)},{"類別":"分帳結果","新台幣":$("settle").textContent,"約日幣":"匯率 1 日幣 = "+rate+" 台幣"}];
 try{
  if(window.XLSX){const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(detail),"明細");XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sum),"統計");const buf=XLSX.write(wb,{bookType:"xlsx",type:"array"});download("沖繩旅行記帳 2026-12.xlsx",new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}))}
  else{const keys=Object.keys(detail[0]);const csv="﻿"+[keys.join(","),...detail.map(o=>keys.map(k=>'"'+String(o[k]).replace(/"/g,'""')+'"').join(","))].join("\n");download("沖繩旅行記帳 2026-12.csv",new Blob([csv],{type:"text/csv"}))}
  stat("匯出完成，檔案在下載資料夾。");
 }catch(err){stat("匯出失敗，請換個瀏覽器再試一次。")}
});
load();
$("rate").value=rate;
today();
render();
stat(canStore?(rows.length?"已載入這支手機上的 "+rows.length+" 筆記錄。":"記錄只存在這支手機的瀏覽器裡，換手機或清除瀏覽資料會不見，行程結束記得匯出。"):"這個瀏覽器不能儲存資料，關掉頁面後記錄會不見，記得先匯出。");
}
