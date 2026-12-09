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
 if(url.includes('/api/admin/messages')&&!url.includes('/visible')&&response.ok){try{const data=await response.clone().json();if(Array.isArray(data.messages))messages=data.messages}catch{}}
 return response;
};
const setStatus=text=>{const el=document.querySelector('#admin-status');if(el)el.textContent=text};
function getMessage(row){
 const label=row.querySelector(':scope > span')?.textContent||'';
 const match=label.match(/^(公开|隐藏)｜([\s\S]*)$/);
 if(!match)return null;
 const [,visible,content]=match;
 return messages.find(m=>Boolean(m.visible)===(visible==='公开')&&String(m.content||'')===content)||null;
}
function formatTime(message){
 const value=message?.created_at??message?.createdAt??message?.timestamp??message?.created??message?.time;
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
 try{
  const response=await nativeFetch(`${API}/api/admin/messages/${encodeURIComponent(message.id)}`,{method:'DELETE',headers:{Authorization:`Bearer ${token}`}});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||`删除失败（HTTP ${response.status}）`);
  messages=messages.filter(m=>String(m.id)!==String(message.id));row.remove();setStatus('留言已删除。');
 }catch(error){setStatus(error.message||'删除失败，请稍后重试。');button.disabled=false}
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

// Recovery for the latest index.html typo: one full-width comma in the modeExcuses array
// prevents the page's entire inline application script from parsing. Re-run that script
// with only that punctuation corrected, keeping its existing application logic intact.
function repairPageScript(){
 if(window.__pageInlineScriptRecovered)return;
 const broken=[...document.scripts].find(script=>!script.src&&script.textContent.includes('const modeExcuses=')&&script.textContent.includes('，\'对面武器太能涂了\''));
 if(!broken)return;
 const corrected=broken.textContent.replace('，\'对面武器太能涂了\'',',\'对面武器太能涂了\'');
 if(corrected===broken.textContent)return;
 window.__pageInlineScriptRecovered=true;
 const replacement=document.createElement('script');
 replacement.textContent=corrected;
 broken.insertAdjacentElement('afterend',replacement);
}
function start(){init();repairPageScript()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
