const $ = id => document.getElementById(id);
let toastTimer;
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
async function api(url, opts={}){const r=await fetch(url,{headers:{"Content-Type":"application/json"},...opts});const d=await r.json();if(!r.ok)throw new Error(d.error||"Ошибка");return d}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function load(){
 try{
  const data=await api("/api/items");
  $("totalCount").textContent=data.length;
  $("queueCount").textContent=data.filter(x=>["В очереди","Готов к проверке"].includes(x.status)).length;
  $("postedCount").textContent=data.filter(x=>x.status==="Опубликован вручную").length;
  $("items").innerHTML=data.length?data.map(x=>`
   <article class="item">
    <div class="item-top"><span class="item-topic">${esc(x.topic||"Без темы")}</span><span class="status">${esc(x.status)}</span></div>
    <div class="item-url">${esc(x.url)}</div><div class="item-comment">${esc(x.comment)}</div>
    <div class="actions">
      <button class="accent" onclick="copyComment(${x.id})">Скопировать текст</button>
      <button onclick="openVideo('${encodeURIComponent(x.url)}')">Открыть видео ↗</button>
      <button onclick="setStatus(${x.id},'Опубликован вручную')">Отметить опубликованным</button>
      <button onclick="removeItem(${x.id})">Удалить</button>
    </div>
   </article>`).join(""):'<div class="empty">Пока пусто. Добавь первое видео.</div>';
 }catch(e){toast(e.message)}
}
async function add(){
 const payload={topic:$("topic").value.trim(),comment:$("comment").value.trim(),url:$("url").value.trim()};
 try{await api("/api/items",{method:"POST",body:JSON.stringify(payload)});$("url").value="";toast("Видео добавлено в очередь");load()}
 catch(e){toast(e.message)}
}
async function setStatus(id,status){try{await api(`/api/items/${id}`,{method:"PATCH",body:JSON.stringify({status})});toast("Статус обновлён");load()}catch(e){toast(e.message)}}
async function removeItem(id){try{await api(`/api/items/${id}`,{method:"DELETE"});toast("Удалено");load()}catch(e){toast(e.message)}}
async function copyComment(id){const data=await api("/api/items");const x=data.find(v=>v.id===id);if(!x)return;try{await navigator.clipboard.writeText(x.comment);toast("Комментарий скопирован")}catch(e){toast("Не удалось скопировать — выдели текст вручную")}}
function openVideo(encoded){window.open(decodeURIComponent(encoded),"_blank","noopener")}
$("addBtn").addEventListener("click",add);$("refreshBtn").addEventListener("click",load);load();
