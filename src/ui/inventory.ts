// The account's wearable collection. Purchases stay in the account; this
// page only equips or removes owned cosmetics and never spends currency.
import { CRYSTAL_CHARM_VARIANTS, type CrystalCharmVariantId } from '../game/crystal_charm';

interface FrameItem {
  id: string;
  name: string;
  description: string;
  color: string;
  glow: string;
}
interface InventoryData {
  owned: string[];
  equippedFrame: string | null;
  accessories: string[];
  equippedAccessory: string | null;
  crystalCharmVariant: CrystalCharmVariantId;
  items: FrameItem[];
}
const CSS = `
.inv-page { position:absolute; inset:0; z-index:30; overflow:auto; padding:20px;
  color:#dce8fa; background:radial-gradient(ellipse at 50% 0%,#20385a 0%,#0a1120 72%);
  font-family:system-ui,sans-serif; }
.inv-head { display:flex; align-items:center; gap:14px; flex-wrap:wrap; margin-bottom:10px; }
.inv-title { margin:0; font-size:clamp(22px,4vw,30px); font-weight:900; }
.inv-back { margin-left:auto; border:1px solid #405a7c; background:#172943; color:#e6efff;
  border-radius:8px; padding:10px 16px; font-weight:700; cursor:pointer; }
.inv-note { color:#91a8c7; font-size:13px; margin:0 0 18px; }
.inv-section { margin:22px 0 12px; color:#e6d7a8; font-size:16px; letter-spacing:.7px; }
.inv-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr)); gap:14px; }
.inv-card { border:1px solid #2c4566; background:linear-gradient(145deg,#172943,#0d1728);
  border-radius:12px; padding:16px; min-height:174px; display:flex; flex-direction:column; gap:10px; }
.inv-frame { width:68px; height:68px; border-radius:50%; display:grid; place-items:center;
  font-size:25px; font-weight:900; background:#101b2e; border:3px solid var(--frame-color);
  box-shadow:0 0 18px var(--frame-glow); }
.inv-gem { width:68px; height:68px; display:grid; place-items:center; border-radius:50%;
  color:#e8ffff; font-size:36px; border:1px solid #9ffaff;
  background:radial-gradient(circle,#eaffff 0 5%,#8ffaff 12%,#20b9d5 32%,#12375a 58%,#101b2e 72%);
  box-shadow:0 0 14px #37eaff,0 0 32px #16b9e888,inset 0 0 16px #d9ffff99; }
.inv-variants { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:5px; }
.inv-variant { border:1px solid var(--variant-color); border-radius:7px; background:#101b2e; color:#dce8fa;
  padding:7px 2px; font-size:9px; font-weight:800; cursor:pointer; }
.inv-variant[aria-pressed="true"] { outline:1px solid var(--variant-color); box-shadow:0 0 10px var(--variant-glow); }
.inv-variant:disabled { opacity:.55; }
.inv-name { font-weight:850; font-size:16px; }
.inv-desc { color:#9bb0ca; font-size:12px; line-height:1.45; flex:1; }
.inv-action { width:100%; padding:10px; border-radius:8px; border:1px solid #8a7137;
  background:#302817; color:#f6df9b; font-weight:800; cursor:pointer; }
.inv-action:disabled { opacity:.55; cursor:default; }
.inv-status { color:#86d9aa; font-size:12px; font-weight:700; }
.inv-empty,.inv-error { padding:18px; border:1px dashed #405a7c; border-radius:12px;
  color:#9bb0ca; background:rgba(10,17,32,.5); }
.inv-error { color:#ff9b9b; }
@media(max-width:560px){.inv-page{padding:14px}.inv-head{gap:9px}}
`;
let cssReady=false;
function ensureCss():void{if(cssReady)return;cssReady=true;const style=document.createElement('style');style.textContent=CSS;document.head.append(style);}
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string):HTMLElementTagNameMap[K]{
 const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;
}
async function request(path:string,body?:unknown):Promise<Record<string,unknown>|null>{
 try{const res=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',
  headers:body===undefined?{}:{'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return await res.json() as Record<string,unknown>;
 }catch{return null;}
}
export function openInventory(container:HTMLElement):()=>void{
 ensureCss();
 const root=el('section','inv-page');
 const title=el('h1','inv-title','Инвентарь');
 const back=el('button','inv-back','Назад');back.type='button';back.addEventListener('click',close);
 const head=el('div','inv-head');head.append(title,back);
 const note=el('p','inv-note','Все купленные украшения хранятся здесь. Надевай или снимай их когда угодно — повторная покупка не нужна.');
 const error=el('div','inv-error');error.hidden=true;
 const frameGrid=el('div','inv-grid');
 const accessoryGrid=el('div','inv-grid');
 root.append(head,note,error,el('h2','inv-section','Рамки профиля'),frameGrid,
  el('h2','inv-section','Аксессуары героев'),accessoryGrid);
 container.append(root);
 let data:InventoryData|null=null;
 let busy=false;
 function close():void{root.remove();}
 function showError(message:string):void{error.hidden=false;error.textContent=message;}
 function makeAction(label:string,run:()=>Promise<void>):HTMLButtonElement{
  const b=el('button','inv-action',label);b.type='button';b.disabled=busy;
  b.addEventListener('click',()=>{if(busy)return;busy=true;draw();void run().finally(()=>{busy=false;draw();});});
  return b;
 }
 function draw():void{
  frameGrid.replaceChildren();accessoryGrid.replaceChildren();
  if(!data){frameGrid.append(el('div','inv-empty','Загружаем инвентарь…'));return;}
  const frames=data.items.filter(item=>data!.owned.includes(item.id));
  if(frames.length===0)frameGrid.append(el('div','inv-empty','Пока нет купленных рамок.'));
  for(const item of frames){
   const equipped=data.equippedFrame===item.id;
   const card=el('article','inv-card');
   const preview=el('div','inv-frame','LA');
   preview.style.setProperty('--frame-color',item.color);preview.style.setProperty('--frame-glow',item.glow);
   const name=el('div','inv-name',item.name);
   const desc=el('div','inv-desc',item.description);
   const action=makeAction(equipped?'Снять':'Надеть',async()=>{
    const result=await request('/api/cosmetics/equip',{frameId:equipped?null:item.id});
    if(!result||typeof result.error==='string')showError(typeof result?.error==='string'?result.error:'Сервер не ответил.');
    else if('equippedFrame' in result)data={...data!,equippedFrame:typeof result.equippedFrame==='string'?result.equippedFrame:null};
   });
   card.append(preview,name,desc,action);
   if(equipped)card.append(el('div','inv-status','Сейчас надето'));
   frameGrid.append(card);
  }
  if(data.accessories.length===0)accessoryGrid.append(el('div','inv-empty','Пока нет купленных аксессуаров.'));
  for(const id of data.accessories){
   const isCharm=id==='crystal_charm';
   const equipped=data.equippedAccessory===id;
   const card=el('article','inv-card');
   const palette=CRYSTAL_CHARM_VARIANTS.find(v=>v.id===(data!.crystalCharmVariant??'azure'))??CRYSTAL_CHARM_VARIANTS[1];
   const gem=el('div','inv-gem','◈');gem.style.borderColor=palette.css;gem.style.boxShadow='0 0 14px '+palette.glow+',0 0 32px '+palette.glow;
   card.append(gem,el('div','inv-name',isCharm?'Кристалл-оберег':id),
    el('div','inv-desc',isCharm?'Универсальный парящий кристалл с сияющим ореолом. Не влияет на характеристики.':'Купленный аксессуар героя.'));
   if(isCharm){
    const variants=el('div','inv-variants');
    for(const variant of CRYSTAL_CHARM_VARIANTS){
     const choice=el('button','inv-variant',variant.name);
     choice.type='button';choice.style.setProperty('--variant-color',variant.css);choice.style.setProperty('--variant-glow',variant.glow);
     choice.setAttribute('aria-pressed',String(data.crystalCharmVariant===variant.id));choice.disabled=busy;
     choice.addEventListener('click',()=>{
      if(busy)return;busy=true;draw();
      void request('/api/accessories/variant',{variant:variant.id}).then(result=>{
       if(!result||typeof result.error==='string'){showError(typeof result?.error==='string'?result.error:'Не удалось изменить вариант.');return;}
       data={...data!,crystalCharmVariant:variant.id};
       try{localStorage.setItem('la-crystal-charm-variant',variant.id);}catch{/* local cache is optional */}
      }).finally(()=>{busy=false;draw();});
     });
     variants.append(choice);
    }
    card.append(variants);
   }
   const action=makeAction(equipped?'Снять':'Надеть',async()=>{
    const result=await request('/api/accessories/equip',{accessoryId:equipped?null:id});
    if(!result||typeof result.error==='string')showError(typeof result?.error==='string'?result.error:'Сервер не ответил.');
    else if('equippedAccessory' in result)data={...data!,equippedAccessory:typeof result.equippedAccessory==='string'?result.equippedAccessory:null};
   });
   card.append(action);if(equipped)card.append(el('div','inv-status','Сейчас надето · '+palette.name));
   accessoryGrid.append(card);
  }
 }
 void request('/api/cosmetics').then(raw=>{
  if(!root.isConnected)return;
  if(!raw||!Array.isArray(raw.items)){data=null;frameGrid.replaceChildren();accessoryGrid.replaceChildren();showError('Не удалось загрузить инвентарь. Попробуй обновить страницу.');return;}
  data={owned:Array.isArray(raw.owned)?raw.owned.filter((v):v is string=>typeof v==='string'):[],
   equippedFrame:typeof raw.equippedFrame==='string'?raw.equippedFrame:null,
   accessories:Array.isArray(raw.accessories)?raw.accessories.filter((v):v is string=>typeof v==='string'):[],
   equippedAccessory:typeof raw.equippedAccessory==='string'?raw.equippedAccessory:null,
   crystalCharmVariant:(CRYSTAL_CHARM_VARIANTS.some(v=>v.id===raw.crystalCharmVariant)?raw.crystalCharmVariant:'azure') as CrystalCharmVariantId,
   items:raw.items as FrameItem[]};
  try{localStorage.setItem('la-crystal-charm-variant',data.crystalCharmVariant);}catch{/* local cache is optional */}
  error.hidden=true;draw();
 });
 return close;
}
