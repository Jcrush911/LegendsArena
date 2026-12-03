import { balanceTag, BALANCE_CSS } from './balances';

interface FrameItem {
  id: string;
  name: string;
  description: string;
  price: number;
  color: string;
  glow: string;
}
interface ShopData {
  laurels: number;
  owned: string[];
  equippedFrame: string | null;
  items: FrameItem[];
}
const CSS = `
${BALANCE_CSS}
.cs-shop { position:absolute; inset:0; z-index:30; overflow:auto; padding:20px; color:#dce8fa;
  background:radial-gradient(ellipse at 50% 0%,#20385a 0%,#0a1120 72%); font-family:system-ui,sans-serif; }
.cs-head { display:flex; align-items:center; gap:14px; flex-wrap:wrap; margin-bottom:18px; }
.cs-title { margin:0; font-size:clamp(22px,4vw,30px); font-weight:900; }
.cs-balance { margin-left:auto; font-size:16px; }
.cs-back { border:1px solid #405a7c; background:#172943; color:#e6efff; border-radius:8px; padding:10px 16px; font-weight:700; }
.cs-note { color:#91a8c7; font-size:13px; margin:0 0 16px; }
.cs-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr)); gap:14px; }
.cs-card { border:1px solid #2c4566; background:linear-gradient(145deg,#172943,#0d1728); border-radius:12px;
  padding:16px; min-height:180px; display:flex; flex-direction:column; gap:10px; }
.cs-preview { width:68px; height:68px; border-radius:50%; display:grid; place-items:center; font-size:26px;
  font-weight:900; background:#101b2e; border:3px solid var(--frame-color); box-shadow:0 0 18px var(--frame-glow); }
.cs-name { font-weight:850; font-size:16px; }
.cs-desc { color:#9bb0ca; font-size:12px; line-height:1.45; flex:1; }
.cs-action { width:100%; padding:10px; border-radius:8px; border:1px solid #8a7137; background:#302817;
  color:#f6df9b; font-weight:800; }
.cs-action:disabled { opacity:.55; }
.cs-status { color:#86d9aa; font-size:12px; font-weight:700; }
.cs-error { color:#ff9b9b; min-height:18px; font-size:12px; }
@media(max-width:560px){.cs-shop{padding:14px}.cs-head{gap:9px}.cs-balance{font-size:14px}}
`;
let cssReady=false;
function ensureCss(){if(cssReady)return;cssReady=true;const style=document.createElement('style');style.textContent=CSS;document.head.append(style);}
function el<K extends keyof HTMLElementTagNameMap>(tag:K, cls:string, text?:string):HTMLElementTagNameMap[K]{
 const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;
}
async function request(path:string, body?:unknown):Promise<Record<string,unknown>|null>{
 try{const res=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',
  headers:body===undefined?{}:{'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return await res.json() as Record<string,unknown>;
 }catch{return null;}
}
export function openCosmeticShop(container:HTMLElement):()=>void{
 ensureCss();
 const root=el('section','cs-shop');
 const title=el('h1','cs-title','Магазин украшений');
 const balance=el('span','cs-balance');
 const back=el('button','cs-back','Назад');
 back.type='button';back.addEventListener('click',close);
 const head=el('div','cs-head');head.append(title,balance,back);
 const note=el('p','cs-note','Покупайте рамки профиля за заработанные кристаллы Арены. Они не влияют на силу героя и характеристики.');
 const grid=el('div','cs-grid');
 const error=el('div','cs-error');
 root.append(head,note,error,grid);
 container.append(root);
 let data:ShopData|null=null;
 let busy=false;
 function close(){root.remove();}
 function draw(){
  if(!data)return;
  balance.replaceChildren(balanceTag('laurels',data.laurels,16));
  grid.replaceChildren();
  for(const item of data.items){
   const card=el('article','cs-card');
   const preview=el('div','cs-preview','LA');
   preview.style.setProperty('--frame-color',item.color);
   preview.style.setProperty('--frame-glow',item.glow);
   const owned=data.owned.includes(item.id);
   const equipped=data.equippedFrame===item.id;
   const name=el('div','cs-name',item.name);
   const desc=el('div','cs-desc',item.description);
   const action=el('button','cs-action',owned?(equipped?'Надето':'Надеть'):'');
   action.type='button';
   if(!owned){action.append(document.createTextNode('Купить за '),balanceTag('laurels',item.price,13));}
   action.disabled=busy||(!owned&&data.laurels<item.price)||equipped;
   action.addEventListener('click',()=>{
    if(busy)return;busy=true;error.textContent='';action.disabled=true;
    void (async()=>{
     const result=owned?await request('/api/cosmetics/equip',{frameId:item.id}):await request('/api/cosmetics/buy',{frameId:item.id});
     if(!result||typeof result.error==='string'){error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';}
     else if(owned){data={...data!,equippedFrame:item.id};}
     else if(typeof result.laurels==='number'&&Array.isArray(result.owned)){
      data={...data!,laurels:result.laurels,owned:result.owned.filter((v):v is string=>typeof v==='string')};
     }
     busy=false;draw();
    })();
   });
   card.append(preview,name,desc,action);
   if(equipped)card.append(el('div','cs-status','Сейчас используется'));
   grid.append(card);
  }
 }
 void request('/api/cosmetics').then(raw=>{
  if(!raw||!Array.isArray(raw.items)||typeof raw.laurels!=='number') {error.textContent='Не удалось загрузить магазин. Войдите в аккаунт и попробуйте ещё раз.';return;}
  data={laurels:raw.laurels,owned:Array.isArray(raw.owned)?raw.owned.filter((v):v is string=>typeof v==='string'):[],
   equippedFrame:typeof raw.equippedFrame==='string'?raw.equippedFrame:null,items:raw.items as FrameItem[]};
  draw();
 });
 return close;
}
