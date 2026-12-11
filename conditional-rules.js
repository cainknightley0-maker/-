const iconStyle=document.createElement('style');
iconStyle.textContent=`
.weapon-picker select{background-repeat:no-repeat;background-position:6px center;background-size:16px 16px;padding-left:28px!important}
.weapon-picker select[data-cat="射击枪"]{background-image:url("pics/射击枪.png")}
.weapon-picker select[data-cat="爆破枪"]{background-image:url("pics/爆破枪.png")}
.weapon-picker select[data-cat="蓄力狙击枪"]{background-image:url("pics/蓄力狙击枪.png")}
.weapon-picker select[data-cat="旋转枪"]{background-image:url("pics/旋转枪.png")}
.weapon-picker select[data-cat="泼桶"]{background-image:url("pics/泼桶.png")}
.weapon-picker select[data-cat="滚筒"]{background-image:url("pics/滚筒.png")}
.weapon-picker select[data-cat="笔刷"]{background-image:url("pics/笔刷.png")}
.weapon-picker select[data-cat="机动枪"]{background-image:url("pics/机动枪.png")}
.weapon-picker select[data-cat="防空伞"]{background-image:url("pics/防空伞.png")}
.weapon-picker select[data-cat="猎鱼弓"]{background-image:url("pics/猎鱼弓.png")}
.weapon-picker select[data-cat="刮水刀"]{background-image:url("pics/刮水刀.png")}
`;
document.head.append(iconStyle);
(()=>{
const CSV_URL='条件借口.csv';let rules=[];
function parseCSV(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());if(!lines.length)return[];const ds=[';',',','\t'],d=ds.sort((a,b)=>lines.slice(0,8).reduce((n,l)=>n+l.split(b).length-l.split(a).length,0))[0];const parse=line=>{const out=[];let v='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){v+='"';i++}else q=!q}else if(c===d&&!q){out.push(v.trim());v=''}else v+=c}out.push(v.trim());return out};const rows=lines.map(parse),h=rows.shift().map(x=>x.replace(/^\uFEFF/,'').trim()),ix=Object.fromEntries(h.map((x,i)=>[x,i]));return rows.map((r,i)=>({row:i+2,mode:(r[ix['模式条件']]||'').trim(),map:(r[ix['地图条件']]||'').trim(),my:[1,2,3].map(n=>(r[ix['我方条件'+n]]||'').trim()).filter(Boolean),opponent:[1,2,3].map(n=>(r[ix['敌方条件'+n]]||'').trim()).filter(Boolean),text:(r[ix['借口']]||'').trim()})).filter(x=>x.text)}
const eq=(a,b)=>String(a||'').trim().toLocaleLowerCase()===String(b||'').trim().toLocaleLowerCase();function matchesWeapon(w,c){return !!w&&[w.name,w.category,w.subWeapon,w.specialWeapon].some(x=>x&&eq(x,c))}function matches(ctx,r){return(!r.mode||r.mode===ctx.mode)&&(!r.map||r.map===ctx.map)&&(!r.my.length||ctx.my&&r.my.every(c=>matchesWeapon(ctx.my,c)))&&(!r.opponent.length||r.opponent.every(c=>(ctx.opponent||[]).some(w=>matchesWeapon(w,c))))}
fetch(CSV_URL,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>rules=parseCSV(t)).catch(e=>console.warn('条件借口加载失败',e));window.ConditionalExcuses={findMatching:ctx=>rules.filter(r=>matches(ctx,r)),isReady:()=>rules.length>0};
document.addEventListener('DOMContentLoaded',()=>{
const style=document.createElement('style');style.textContent='.weapon-picker{display:flex;width:100%;min-width:0;gap:0}.weapon-picker select{flex:0 0 25%;width:25%;min-width:0;padding:10px 5px 10px 28px;border-radius:12px 0 0 12px;white-space:nowrap;overflow:hidden;background-repeat:no-repeat;background-position:6px center;background-size:16px 16px}.weapon-picker input{flex:1 1 75%;width:75%;min-width:0;border-radius:0 12px 12px 0}.multi-row .weapon-picker{flex:1}.options .option[hidden]{display:none!important}.optional-note,.required,.mode-label .required{color:#ff63aa!important;font-size:.76rem;font-weight:700;white-space:nowrap}.excuse-parts{align-items:flex-start!important}.excuse-parts textarea{flex:1 1 0;min-width:0;min-height:58px;height:58px;padding:12px 13px;border:1px solid var(--line);border-radius:12px;background:#10131c;color:#fff;font:800 clamp(1.05rem,3vw,1.45rem)/1.45 system-ui,-apple-system,\"Segoe UI\",\"Noto Sans SC\",sans-serif;text-align:center;white-space:pre-wrap;overflow:hidden;resize:none}@media(max-width:560px){.weapon-picker select{flex-basis:27%;width:27%;font-size:.78rem;padding-inline:3px}.excuse-parts{flex-direction:column}.excuse-parts textarea{width:100%;flex:auto}}.weapon-picker select[data-cat="射击枪"]{background-image:url("pics/射击枪.png")}
.weapon-picker select[data-cat="爆破枪"]{background-image:url("pics/爆破枪.png")}
.weapon-picker select[data-cat="蓄力狙击枪"]{background-image:url("pics/蓄力狙击枪.png")}
.weapon-picker select[data-cat="旋转枪"]{background-image:url("pics/旋转枪.png")}
.weapon-picker select[data-cat="泼桶"]{background-image:url("pics/泼桶.png")}
.weapon-picker select[data-cat="滚筒"]{background-image:url("pics/滚筒.png")}
.weapon-picker select[data-cat="笔刷"]{background-image:url("pics/笔刷.png")}
.weapon-picker select[data-cat="机动枪"]{background-image:url("pics/机动枪.png")}
.weapon-picker select[data-cat="防空伞"]{background-image:url("pics/防空伞.png")}
.weapon-picker select[data-cat="猎鱼弓"]{background-image:url("pics/猎鱼弓.png")}
.weapon-picker select[data-cat="刮水刀"]{background-image:url("pics/刮水刀.png")}';document.head.append(style);
const weapons=window.WEAPON_DATA?.weapons||[],categories=[...new Set(weapons.map(w=>w.category))];const optional=n=>{if(n&&!n.querySelector('.optional-note')){const x=document.createElement('small');x.className='optional-note';x.textContent='*非必选';n.append(' ',x)}};
const mode=document.querySelector('#mode');if(mode){mode.required=false;const label=mode.closest('label')?.querySelector('.required');if(label)label.textContent='*非必选';let option=mode.querySelector('option[value="__OPTIONAL_MODE__"]');if(!option){option=document.createElement('option');option.value='__OPTIONAL_MODE__';option.textContent='不指定模式';mode.append(option)}}
for(const id of ['my-weapon','teammate-input','opponent-input']){const input=document.getElementById(id);if(!input)continue;optional(input.closest('.field')?.querySelector(':scope > span'));const wrap=document.createElement('div');wrap.className='weapon-picker';const select=document.createElement('select');select.setAttribute('aria-label','武器分类');select.dataset.cat='全部分类';select.innerHTML='<option value="" data-cat="全部分类">全部分类</option>'+categories.map(c=>`<option value="${c}" data-cat="${c}">${c}</option>`).join('');;const oldParent=input.parentNode;oldParent.insertBefore(wrap,input);wrap.append(select,input);const list=input.closest('.search-box')?.querySelector('.options');const filter=()=>{if(!list)return;const category=select.value;for(const opt of list.querySelectorAll('.option')){const meta=opt.querySelector('small')?.textContent||'';opt.hidden=!!category&&!meta.startsWith(category+' ·')}};if(list)new MutationObserver(filter).observe(list,{childList:true,subtree:true});input.addEventListener('input',filter);input.addEventListener('focus',filter);select.addEventListener('change',()=>{select.dataset.cat=select.value||'全部分类';input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));requestAnimationFrame(filter)});
for(const id of ['map','teammate-input','opponent-input'])optional(document.getElementById(id)?.closest('.field')?.querySelector(':scope > span'));
// Remove the explicit Add buttons; selecting a teammate/opponent weapon adds it immediately.
document.querySelectorAll('[data-add]').forEach(button=>button.remove());
document.addEventListener('click',e=>{const option=e.target.closest('.option');if(!option)return;const list=option.closest('.options');const side=list?.id==='teammate-options'?'teammate':list?.id==='opponent-options'?'opponent':null;if(!side)return;setTimeout(()=>{if(typeof window.addWeapon==='function')window.addWeapon(side)},0)});
// Run in capture phase so the inline generator sees the optional-mode sentinel before its validation.
const form=document.querySelector('#excuse-form');if(mode&&form)form.addEventListener('submit',()=>{if(!mode.value){mode.value='__OPTIONAL_MODE__';setTimeout(()=>{mode.value=''},0)}},true);
const result=document.querySelector('#excuse-parts');if(result)new MutationObserver(()=>{for(const old of result.querySelectorAll('input')){const area=document.createElement('textarea');area.readOnly=true;area.value=old.value;area.rows=1;old.replaceWith(area);area.style.height='auto';area.style.height=Math.max(58,area.scrollHeight)+'px'}}).observe(result,{childList:true});
});
})();
