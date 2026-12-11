(()=>{
const CSV_URL='条件借口.csv';let rules=[];
function parseCSV(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());if(!lines.length)return[];const ds=[';',',','\t'],d=ds.sort((a,b)=>lines.slice(0,8).reduce((n,l)=>n+l.split(b).length-l.split(a).length,0))[0];const parse=line=>{const out=[];let v='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){v+='"';i++}else q=!q}else if(c===d&&!q){out.push(v.trim());v=''}else v+=c}out.push(v.trim());return out};const rows=lines.map(parse),h=rows.shift().map(x=>x.replace(/^\uFEFF/,'').trim()),ix=Object.fromEntries(h.map((x,i)=>[x,i]));return rows.map((r,i)=>({row:i+2,mode:(r[ix['模式条件']]||'').trim(),map:(r[ix['地图条件']]||'').trim(),my:[1,2,3].map(n=>(r[ix['我方条件'+n]]||'').trim()).filter(Boolean),opponent:[1,2,3].map(n=>(r[ix['敌方条件'+n]]||'').trim()).filter(Boolean),text:(r[ix['借口']]||'').trim()})).filter(x=>x.text)}
const eq=(a,b)=>String(a||'').trim().toLocaleLowerCase()===String(b||'').trim().toLocaleLowerCase();function matchesWeapon(w,c){return !!w&&[w.name,w.category,w.subWeapon,w.specialWeapon].some(x=>x&&eq(x,c))}function matches(ctx,r){return(!r.mode||r.mode===ctx.mode)&&(!r.map||r.map===ctx.map)&&(!r.my.length||ctx.my&&r.my.every(c=>matchesWeapon(ctx.my,c)))&&(!r.opponent.length||r.opponent.every(c=>(ctx.opponent||[]).some(w=>matchesWeapon(w,c))))}
fetch(CSV_URL,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>rules=parseCSV(t)).catch(e=>console.warn('条件借口加载失败',e));window.ConditionalExcuses={findMatching:ctx=>rules.filter(r=>matches(ctx,r)),isReady:()=>rules.length>0};

document.addEventListener('DOMContentLoaded',()=>{
const style=document.createElement('style');
style.textContent=`
.weapon-picker{display:flex;width:100%;min-width:0;gap:0}
.custom-cat-wrap{position:relative;flex:0 0 25%;width:25%;z-index:30}
.custom-cat-btn{width:100%;height:100%;min-height:48px;padding:10px 5px;border:1px solid var(--line);border-radius:12px 0 0 12px;background:#10131c;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;font-size:.85rem;white-space:nowrap}
.custom-cat-btn img{width:16px;height:16px;object-fit:contain}
.custom-cat-list{display:none;position:absolute;top:calc(100% + 4px);left:0;min-width:120px;background:#171b27;border:1px solid var(--line);border-radius:12px;padding:5px;margin:0;list-style:none;box-shadow:0 12px 30px #0008;max-height:270px;overflow-y:auto}
.custom-cat-list.open{display:block}
.custom-cat-list li{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:.84rem;color:#e8eaf0;white-space:nowrap}
.custom-cat-list li:hover{background:#2a2f3d;color:var(--lime)}
.custom-cat-list li img{width:16px;height:16px;object-fit:contain}
.weapon-picker input{flex:1 1 75%;width:75%;min-width:0;border-radius:0 12px 12px 0}
.multi-row .weapon-picker{flex:1}
.options .option[hidden]{display:none!important}
.optional-note,.required,.mode-label .required{color:#ff63aa!important;font-size:.76rem;font-weight:700;white-space:nowrap}
.excuse-parts{align-items:flex-start!important}
.excuse-parts textarea{flex:1 1 0;min-width:0;min-height:58px;height:58px;padding:12px 13px;border:1px solid var(--line);border-radius:12px;background:#10131c;color:#fff;font:800 clamp(1.05rem,3vw,1.45rem)/1.45 system-ui,-apple-system,"Segoe UI","Noto Sans SC",sans-serif;text-align:center;white-space:pre-wrap;overflow:hidden;resize:none}
@media(max-width:560px){.custom-cat-wrap{flex-basis:27%;width:27%}.excuse-parts{flex-direction:column}.excuse-parts textarea{width:100%;flex:auto}}
`;
document.head.append(style);

const weapons=window.WEAPON_DATA?.weapons||[],categories=[...new Set(weapons.map(w=>w.category))];
const optional=n=>{if(n&&!n.querySelector('.optional-note')){const x=document.createElement('small');x.className='optional-note';x.textContent='*非必选';n.append(' ',x)}};

const mode=document.querySelector('#mode');if(mode){mode.required=false;const label=mode.closest('label')?.querySelector('.required');if(label)label.textContent='*非必选';let option=mode.querySelector('option[value="__OPTIONAL_MODE__"]');if(!option){option=document.createElement('option');option.value='__OPTIONAL_MODE__';option.textContent='不指定模式';mode.append(option)}}

for(const id of ['my-weapon','teammate-input','opponent-input']){
  const input=document.getElementById(id);if(!input)continue;
  optional(input.closest('.field')?.querySelector(':scope > span'));
  const wrap=document.createElement('div');wrap.className='weapon-picker';
  
  // 自定义分类下拉框
  const catWrap=document.createElement('div');catWrap.className='custom-cat-wrap';
  const btn=document.createElement('button');btn.type='button';btn.className='custom-cat-btn';
  btn.innerHTML='<span>全部分类</span>';
  const ul=document.createElement('ul');ul.className='custom-cat-list';
  
  let currentCategory='';
  
  const createLi=(name, val)=>{
    const li=document.createElement('li');
    const iconName=val?`pics/${val}.png`:'';
    li.innerHTML=`${iconName?`<img src="${iconName}" alt="">`:''}<span>${name}</span>`;
    li.dataset.value=val;
    li.addEventListener('click',()=>{
      currentCategory=val;
      btn.innerHTML=li.innerHTML;
      ul.classList.remove('open');
      input.focus();
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    return li;
  };
  
  ul.append(createLi('全部分类',''));
  categories.forEach(c=>ul.append(createLi(c,c)));
  
  btn.addEventListener('click',(e)=>{
    e.stopPropagation();
    ul.classList.toggle('open');
  });
  document.addEventListener('click',()=>ul.classList.remove('open'));
  
  catWrap.append(btn,ul);
  wrap.append(catWrap,input);
  
  const oldParent=input.parentNode;oldParent.insertBefore(wrap,input);
  
  const list=input.closest('.search-box')?.querySelector('.options');
  const filter=()=>{
    if(!list)return;
    const category=currentCategory;
    for(const opt of list.querySelectorAll('.option')){
      const meta=opt.querySelector('small')?.textContent||'';
      opt.hidden=!!category&&!meta.startsWith(category+' ·');
    }
  };
  
  if(list)new MutationObserver(filter).observe(list,{childList:true,subtree:true});
  input.addEventListener('input',filter);
  input.addEventListener('focus',filter);
}

for(const id of ['map','teammate-input','opponent-input'])optional(document.getElementById(id)?.closest('.field')?.querySelector(':scope > span'));

document.querySelectorAll('[data-add]').forEach(button=>button.remove());
document.addEventListener('click',e=>{const option=e.target.closest('.option');if(!option)return;const list=option.closest('.options');const side=list?.id==='teammate-options'?'teammate':list?.id==='opponent-options'?'opponent':null;if(!side)return;setTimeout(()=>{if(typeof window.addWeapon==='function')window.addWeapon(side)},0)});

const form=document.querySelector('#excuse-form');if(mode&&form)form.addEventListener('submit',()=>{if(!mode.value){mode.value='__OPTIONAL_MODE__';setTimeout(()=>{mode.value=''},0)}},true);
const result=document.querySelector('#excuse-parts');if(result)new MutationObserver(()=>{for(const old of result.querySelectorAll('input')){const area=document.createElement('textarea');area.readOnly=true;area.value=old.value;area.rows=1;old.replaceWith(area);area.style.height='auto';area.style.height=Math.max(58,area.scrollHeight)+'px'}}).observe(result,{childList:true});
});
})();
