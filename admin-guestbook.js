(()=>{
const API='https://excuse-like-api.cainknightley0.workers.dev';
const nativeFetch=window.fetch.bind(window);
let adminToken='';
let adminMessages=[];
let observer;

// Capture only authenticated admin responses; public guestbook rendering is untouched.
window.fetch=async(...args)=>{
  const response=await nativeFetch(...args);
  const request=args[0],url=String(request?.url||request||'');
  const options=args[1]||{};
  const headers=new Headers(options.headers||request?.headers||{});
  const authorization=headers.get('Authorization')||headers.get('authorization');
  if(authorization?.startsWith('Bearer ')) adminToken=authorization.slice(7);
  if(url.includes('/api/admin/login')&&response.ok){
    try{const payload=await response.clone().json();if(payload.token)adminToken=payload.token}catch{}
  }
  if(url.includes('/api/admin/messages')&&!url.includes('/visible')&&!url.includes('/delete')&&response.ok){
    try{const payload=await response.clone().json();if(Array.isArray(payload.messages))adminMessages=payload.messages}catch{}
  }
  return response;
};

function findMessage(row){
  const label=row.querySelector('span')?.textContent||'';
  const match=label.match(/^(公开|隐藏)｜([\\s\\S]*)$/);
  if(!match)return null;
  const [,visibility,content]=match;
  return adminMessages.find(message=>Boolean(message.visible)=== (visibility==='公开') && String(message.content||'')===content);
}
function formatTime(message){
  const raw=message?.createdAt??message?.created_at??message?.timestamp??message?.created??message?.time;
  if(!raw)return '留言时间：接口未提供';
  const date=new Date(raw);
  return `留言时间：${Number.isNaN(date.getTime())?String(raw):date.toLocaleString('zh-CN',{hour12:false})}`;
}
function setAdminStatus(message){const status=document.querySelector('#admin-status');if(status)status.textContent=message}
async function deleteMessage(message,row,button){
  if(!adminToken){setAdminStatus('管理员登录状态失效，请重新登录。');return}
  if(message?.id==null){setAdminStatus('无法识别留言 ID，暂不能删除。');return}
  if(!window.confirm(`确定永久删除这条留言？\\n\\n${message.content||''}`))return;
  button.disabled=true;setAdminStatus('正在删除留言…');
  const headers={'Content-Type':'application/json',Authorization:`Bearer ${adminToken}`};
  const attempts=[
    ()=>nativeFetch(`${API}/api/admin/messages/delete`,{method:'POST',headers,body:JSON.stringify({id:message.id})}),
    ()=>nativeFetch(`${API}/api/admin/messages/${encodeURIComponent(message.id)}`,{method:'DELETE',headers})
  ];
  let lastError;
  for(const send of attempts){
    try{
      const response=await send();
      if(response.ok){
        setAdminStatus('留言已删除。');
        if(typeof window.loadAdminMessages==='function')await window.loadAdminMessages();else row.remove();
        if(typeof window.loadPublicMessages==='function')await window.loadPublicMessages();
        return;
      }
      if(response.status!==404&&response.status!==405){
        let payload={};try{payload=await response.json()}catch{}
        lastError=new Error(payload.error||`删除失败（HTTP ${response.status}）`);
      }else lastError=new Error('Worker 尚未提供留言删除接口。');
    }catch(error){lastError=error}
  }
  setAdminStatus(lastError?.message||'删除失败；请检查 Worker 删除接口。');button.disabled=false;
}
function enhanceAdminRows(){
  const box=document.querySelector('#admin-messages');
  if(!box)return;
  for(const row of box.querySelectorAll('.admin-row')){
    if(row.dataset.adminEnhancement==='done')continue;
    const text=row.querySelector('span');
    if(!text)continue;
    const message=findMessage(row);
    const time=document.createElement('small');
    time.className='admin-message-time';
    time.textContent=formatTime(message);
    text.append(time);
    const buttons=row.querySelectorAll('button');
    const existingActions=buttons[0]?.parentElement===row?buttons[0].parentElement:null;
    const actions=existingActions||document.createElement('div');
    actions.classList.add('admin-message-actions');
    if(!existingActions){row.append(actions);for(const button of buttons)actions.append(button)}
    const remove=document.createElement('button');
    remove.type='button';remove.className='admin-delete-button';remove.textContent='删除留言';
    remove.addEventListener('click',()=>deleteMessage(message,row,remove));
    actions.append(remove);
    row.dataset.adminEnhancement='done';
  }
}
function init(){
  const style=document.createElement('style');
  style.textContent='.admin-message-time{display:block;margin-top:5px;color:var(--muted);font-size:.76rem;font-weight:400}.admin-message-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}.admin-delete-button{min-height:38px;padding:0 12px;border-radius:9px;background:#713349;color:#fff;font:inherit;font-weight:700}.admin-delete-button:disabled{opacity:.55;cursor:wait}@media(max-width:560px){.admin-row{flex-wrap:wrap}.admin-message-actions{margin-left:auto}}';
  document.head.append(style);
  const box=document.querySelector('#admin-messages');
  if(!box)return;
  observer=new MutationObserver(enhanceAdminRows);observer.observe(box,{childList:true,subtree:true});enhanceAdminRows();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
