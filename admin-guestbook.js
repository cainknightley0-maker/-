(()=>{
const API='https://excuse-like-api.cainknightley0.workers.dev';
const nativeFetch=window.fetch.bind(window);
let messages=[];
let token='';
window.adminGuestbookToken='';
window.fetch=async(...args)=>{
 const response=await nativeFetch(...args);
 const request=args[0],url=String(request?.url||request||''),options=args[1]||{};
 const headers=new Headers(options.headers||request?.headers||{}),auth=headers.get('Authorization');
 if(auth?.startsWith('Bearer ')){token=auth.slice(7);window.adminGuestbookToken=token}
 if(url.includes('/api/admin/login')&&response.ok){try{const data=await response.clone().json();if(data.token){token=data.token;window.adminGuestbookToken=token}}catch{}}
 if(url.includes('/api/admin/messages')&&!url.includes('/visible')&&!url.includes('/delete')&&response.ok){try{const data=await response.clone().json();if(Array.isArray(data.messages))messages=data.messages}catch{}}
 return response;
};
const setStatus=text=>{const el=document.querySelector('#admin-status');if(el)el.textContent=text};
function getMessage(row){
 const text=row.querySelector(':scope > span')?.textContent||'';
 const match=text.match(/^(公开|隐藏)｜([\s\S]*)$/);
 if(!match)return null;
 const [,visible,content]=match;
 return messages.find(m=>Boolean(m.visible)===(visible==='公开')&&String(m.content||'')===content)||null;
}
function formatTime(message){
 const value=message?.createdAt??message?.created_at??message?.timestamp??message?.created??message?.time;
 if(!value)return '留言时间：暂无时间数据';
 const date=new Date(value);
 return `留言时间：${Number.isNaN(date.getTime())?String(value):date.toLocaleString('zh-CN',{hour12:false})}`;
}
async function deleteMessage(message,row,button){
 token=window.adminGuestbookToken||token;
 if(!token){setStatus('管理员登录状态失效，请重新登录。');return}
 if(message?.id==null){setStatus('接口未返回留言 ID，无法安全删除。');return}
 if(!confirm(`确定永久删除这条留言？\n\n${message.content||''}`))return;
 button.disabled=true;setStatus('正在删除留言…');
 const headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
 const requests=[
  ()=>nativeFetch(`${API}/api/admin/messages/delete`,{method:'POST',headers,body:JSON.stringify({id:message.id})}),
  ()=>nativeFetch(`${API}/api/admin/messages/${encodeURIComponent(message.id)}`,{method:'DELETE',headers})
 ];
 let failure='留言删除接口尚未部署。';
 for(const send of requests){
  try{
   const response=await send();
   if(response.ok){setStatus('留言已删除。');messages=messages.filter(m=>String(m.id)!==String(message.id));row.remove();return}
   if(response.status!==404&&response.status!==405){let data={};try{data=await response.json()}catch{}failure=data.error||`删除失败（HTTP ${response.status}）`}
  }catch(error){failure=error.message||failure}
 }
 setStatus(failure);button.disabled=false;
}
function enhance(){
 const box=document.querySelector('#admin-messages');if(!box)return;
 for(const row of box.querySelectorAll('.admin-row')){
  if(row.dataset.guestbookAdminEnhanced==='1')continue;
  const text=row.querySelector(':scope > span');if(!text)continue;
  const message=getMessage(row);
  const time=document.createElement('small');time.className='admin-message-time';time.textContent=formatTime(message);text.append(time);
  let actions=row.querySelector(':scope > .admin-message-actions');
  if(!actions){actions=document.createElement('div');actions.className='admin-message-actions';const buttons=[...row.querySelectorAll(':scope > button')];row.append(actions);buttons.forEach(b=>actions.append(b))}
  const remove=document.createElement('button');remove.type='button';remove.className='admin-delete-button';remove.textContent='删除留言';remove.addEventListener('click',()=>deleteMessage(message,row,remove));actions.append(remove);
  row.dataset.guestbookAdminEnhanced='1';
 }
}
function init(){
 const style=document.createElement('style');style.textContent='.admin-message-time{display:block;margin-top:5px;color:var(--muted);font-size:.76rem;font-weight:400}.admin-message-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}.admin-delete-button{min-height:38px;padding:0 12px;border:0;border-radius:9px;background:#713349;color:#fff;font:inherit;font-weight:700;cursor:pointer}.admin-delete-button:disabled{opacity:.55;cursor:wait}@media(max-width:560px){.admin-row{flex-wrap:wrap}.admin-message-actions{margin-left:auto}}';document.head.append(style);
 const box=document.querySelector('#admin-messages');if(box)new MutationObserver(enhance).observe(box,{childList:true,subtree:true});enhance();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
