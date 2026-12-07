(function(){
const CSV_URL='条件借口.csv';
let rules=[];
function parseCSV(text){text=text.replace(/^\uFEFF/, '');const lines=text.split(/\r?\n/).filter(line=>line.trim());if(!lines.length)return[];
const counts={';':0,',':0,'\t':0};for(const line of lines.slice(0,5)){for(const d of Object.keys(counts))counts[d]+=line.split(d).length-1}const delimiter=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]||',';
function parseLine(line){const out=[];let cur='',quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(quoted&&line[i+1]==='"'){cur+='"';i++}else quoted=!quoted}else if(ch===delimiter&&!quoted){out.push(cur.trim());cur=''}else cur+=ch}out.push(cur.trim());return out}
const rows=lines.map(parseLine);const headers=rows.shift().map(h=>h.replace(/^\uFEFF/, '').trim());const col={};headers.forEach((h,i)=>col[h]=i);
return rows.filter(row=>row.length>1).map((row,i)=>({row:i+2,mode:(row[col['模式条件']]||'').trim(),map:(row[col['地图条件']]||'').trim(),my:[1,2,3].map(n=>(row[col['我方条件'+n]]||'').trim()).filter(Boolean),opponent:[1,2,3].map(n=>(row[col['敌方条件'+n]]||'').trim()).filter(Boolean),text:(row[col['借口']]||'').trim()})).filter(r=>r.text)}
function exactOrPartial(value,condition){const a=value.trim().toLowerCase(),b=condition.trim().toLowerCase();return a===b||a.includes(b)||b.includes(a)}
function weaponMatches(weapon,condition){if(!weapon)return false;return[weapon.name,weapon.category,weapon.subWeapon,weapon.specialWeapon].some(value=>value&&exactOrPartial(value,condition))}
function matchConditions(context,rule){if(rule.mode&&rule.mode!==context.mode)return false;if(rule.map&&rule.map!==context.map)return false;if(rule.my.length){if(!context.my)return false;if(!rule.my.every(condition=>weaponMatches(context.my,condition)))return false}if(rule.opponent.length){const opponent=context.opponent||[];if(!rule.opponent.every(condition=>opponent.some(weapon=>weaponMatches(weapon,condition))))return false}return true}
async function load(){try{const response=await fetch(CSV_URL,{cache:'no-store'});if(!response.ok)return;const text=await response.text();rules=parseCSV(text)}catch(error){console.warn('条件借口加载失败',error)}}
load();window.ConditionalExcuses={findMatching(context){return rules.filter(rule=>matchConditions(context,rule))}};
})();
