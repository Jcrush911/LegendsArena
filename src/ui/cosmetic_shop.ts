import { balanceTag, BALANCE_CSS } from './balances';
import { CRYSTAL_CHARM_VARIANTS, HERO_GLOW_VARIANTS } from '../game/crystal_charm';
import { HERO_ORNAMENT_FAMILIES, HERO_ORNAMENT_VARIANTS } from '../game/hero_ornaments';
import { cosmeticStatsLabel } from '../sim/content/cosmetic_stats';
import { CHAMPION_LIST } from '../sim/content/champions';
import { championBlurb, championDisplayName, championRoleLabel } from './champion_localization';
import { SKINS } from '../sim/content/skins';

interface FrameItem { id:string; name:string; description:string; price:number; color:string; glow:string; }
function accessoryPrice(id:string):number{const tier=id.slice(id.lastIndexOf('_')+1);return tier==='bronze'?600:tier==='azure'?900:tier==='emerald'?1200:tier==='crimson'?1500:tier==='royal'?1800:0;}
interface ShopData { laurels:number; embers:number; owned:string[]; equippedFrame:string|null; accessories:string[]; equippedAccessory:string|null; equippedAccessories:string[]; items:FrameItem[]; ownedSkins?:Record<string,number[]>; equippedSkins?:Record<string,number>; }
const CSS=`
${BALANCE_CSS}
.cs-shop{position:absolute;inset:0;z-index:30;overflow:auto;padding:20px;color:#dce8fa;background:radial-gradient(ellipse at 50% 0%,#20385a 0%,#0a1120 72%);font-family:system-ui,sans-serif}
.cs-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px}.cs-title{margin:0;font-size:clamp(22px,4vw,30px);font-weight:900}.cs-balance{margin-left:auto;font-size:16px}
.cs-tabs{display:flex;gap:8px;margin:0 0 14px;flex-wrap:wrap}.cs-grid[hidden],.cs-skin-grid[hidden]{display:none!important}.cs-tab{border:1px solid #405a7c;background:#172943;color:#c5d6ed;border-radius:9px;padding:9px 18px;font-weight:850}.cs-tab.active{border-color:#e4c36d;background:#3a301c;color:#ffe6a0}.cs-skin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}.cs-skin-card{display:grid;grid-template-columns:76px 1fr;gap:10px 13px;align-items:center;border:1px solid #344d6d;border-radius:13px;padding:12px;background:linear-gradient(145deg,#172943,#0d1728)}.cs-skin-portrait{width:76px;height:76px;object-fit:cover;border-radius:10px;border:2px solid var(--skin-color);box-shadow:0 0 15px var(--skin-glow);background:#101b2e}.cs-skin-info{min-width:0}.cs-skin-title{font-weight:900;color:#f1f5ff}.cs-skin-role{font-size:11px;color:#9bb0ca;margin-top:3px}.cs-skin-stats{grid-column:1/-1;color:#e6d49e;background:#101b2e;border-radius:8px;padding:9px;font-size:12px;line-height:1.5}.cs-skin-action{grid-column:1/-1;width:100%;padding:10px;border-radius:8px;border:1px solid #8a7137;background:#302817;color:#f6df9b;font-weight:800}.cs-skin-action:disabled{opacity:.55}.cs-back{border:1px solid #405a7c;background:#172943;color:#e6efff;border-radius:8px;padding:10px 16px;font-weight:700}
.cs-note{color:#91a8c7;font-size:13px;margin:0 0 16px}.cs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:14px}
.cs-section-head{grid-column:1/-1;padding:10px 2px 2px;border-bottom:1px solid #344d6d;margin-top:8px}.cs-section-kicker{color:#8da9cb;font-size:11px;font-weight:900;letter-spacing:.16em}.cs-section-title{margin:3px 0 5px;font-size:19px;font-weight:900;color:#f0f5ff}.cs-section-copy{margin:0 0 10px;color:#91a8c7;font-size:12px;line-height:1.45}.cs-card{position:relative;border:1px solid #2c4566;background:linear-gradient(145deg,#172943,#0d1728);border-radius:12px;padding:16px;min-height:180px;display:flex;flex-direction:column;gap:10px}.cs-step{align-self:flex-start;border:1px solid #496486;border-radius:5px;padding:2px 7px;color:#a9c1df;font-size:10px;font-weight:900;letter-spacing:.08em}
.cs-preview{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;font-size:25px;font-weight:900;background:#101b2e;border:3px solid var(--frame-color);box-shadow:0 0 18px var(--frame-glow)}
.cs-name{font-weight:850;font-size:16px}.cs-desc{color:#9bb0ca;font-size:12px;line-height:1.45;flex:1}
.cs-action{width:100%;padding:10px;border-radius:8px;border:1px solid #8a7137;background:#302817;color:#f6df9b;font-weight:800}.cs-action:disabled{opacity:.55}
.cs-status{color:#86d9aa;font-size:12px;font-weight:700}.cs-stats{color:#e4d29b;font-size:11px;line-height:1.5;border-top:1px solid #344d6d;padding-top:7px}.cs-gem{width:76px;height:76px;display:grid;place-items:center;position:relative;border-radius:50%;color:#e8ffff;font-size:38px;font-weight:900;background:radial-gradient(circle,#eaffff 0 5%,var(--gem-color) 30%,#12375a 60%,#101b2e 74%);border:1px solid var(--gem-color);box-shadow:0 0 14px var(--gem-glow),0 0 32px var(--gem-glow),inset 0 0 16px #d9ffff99}
.cs-gem:before,.cs-gem:after{content:'';position:absolute;inset:7px;border:1px solid #ffffff88;border-radius:50%;transform:rotate(35deg) scaleX(.58)}.cs-gem:after{transform:rotate(-35deg) scaleX(.58)}
.cs-price{color:#e8cc74;font-size:14px;font-weight:900}.cs-error{color:#ff9b9b;min-height:18px;font-size:12px}
@media(max-width:560px){.cs-shop{padding:14px}.cs-head{gap:9px}.cs-balance{font-size:14px}}
`;
let cssReady=false;function ensureCss(){if(cssReady)return;cssReady=true;const style=document.createElement('style');style.textContent=CSS;document.head.append(style);}
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text?:string):HTMLElementTagNameMap[K]{const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function sectionHeading(number:string,title:string,copy:string):HTMLElement{const head=el('div','cs-section-head');head.append(el('div','cs-section-kicker',number+' · КАТЕГОРИЯ'),el('h2','cs-section-title',title),el('p','cs-section-copy',copy));return head;}
async function request(path:string,body?:unknown):Promise<Record<string,unknown>|null>{try{const res=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:body===undefined?{}:{'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return await res.json() as Record<string,unknown>;}catch{return null;}}
export function openCosmeticShop(container:HTMLElement):()=>void{
 ensureCss();const root=el('section','cs-shop');const title=el('h1','cs-title','Магазин кристаллов');const balance=el('span','cs-balance');const back=el('button','cs-back','Назад');back.type='button';back.addEventListener('click',close);
 const head=el('div','cs-head');head.append(title,balance,back);const note=el('p','cs-note','Косметические предметы покупаются за лавры и хранятся в инвентаре. В каждой категории одновременно можно носить только один предмет.');const error=el('div','cs-error');const tabs=el('div','cs-tabs');const mainTab=el('button','cs-tab active','Магазин');const skinsTab=el('button','cs-tab','Облики');mainTab.type=skinsTab.type='button';const grid=el('div','cs-grid');const skinGrid=el('div','cs-skin-grid');skinGrid.hidden=true;tabs.append(mainTab,skinsTab);mainTab.addEventListener('click',()=>{grid.hidden=false;skinGrid.hidden=true;mainTab.classList.add('active');skinsTab.classList.remove('active');});skinsTab.addEventListener('click',()=>{grid.hidden=true;skinGrid.hidden=false;skinsTab.classList.add('active');mainTab.classList.remove('active');});root.append(head,note,error,tabs,grid,skinGrid);container.append(root);
 let data:ShopData|null=null;let busy=false;function close(){root.remove();}
 function draw(){
  grid.replaceChildren();if(!data){grid.append(el('div','cs-desc','Загружаем товары…'));return;}balance.replaceChildren(balanceTag('laurels',data.laurels,16),document.createTextNode('  '),balanceTag('embers',data.embers,16));
  grid.append(sectionHeading('00','Обмен валюты','Покупка Лавров за Эмберы. Курс фиксированный: 1 Эмбер = 2 Лавра. Обмен только в этом направлении.'));
  const exchangeCard=el('article','cs-card');
  exchangeCard.append(el('div','cs-step','ОБМЕН 1 : 2'),el('div','cs-name','2 Лавра за 1 Эмбер'),el('div','cs-desc','Эмберы списываются с баланса, Лавры зачисляются на аккаунт. Обратный обмен недоступен.'));
  const exchangeButton=el('button','cs-action','');exchangeButton.type='button';exchangeButton.append(document.createTextNode('Обменять '),balanceTag('embers',1,13),document.createTextNode(' на '),balanceTag('laurels',2,13));
  exchangeButton.disabled=busy||data.embers<1;
  exchangeButton.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=await request('/api/shop/exchange-laurels',{});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';else if(typeof result.laurels==='number'&&typeof result.embers==='number'){data={...data!,laurels:result.laurels,embers:result.embers};}busy=false;draw();})();});
  exchangeCard.append(exchangeButton);grid.append(exchangeCard);
  grid.append(sectionHeading('02','Мантия Героя','Особая мантия. Надевается независимо от остальных аксессуаров и не занимает их слоты.'));
  {
    const id='hero_mantle';const owned=data.accessories.includes(id);const equipped=data.equippedAccessories.includes(id);
    const card=el('article','cs-card');const preview=el('div','cs-preview','♜');preview.style.setProperty('--frame-color','#d9ad58');preview.style.setProperty('--frame-glow','rgba(217,173,88,.55)');preview.style.color='#d9ad58';
    card.append(preview,el('div','cs-name','Мантия Героя'),el('div','cs-desc','Парадная ало-золотая мантия с золотой отделкой и плечевой застёжкой. Не занимает обычный слот аксессуаров и сочетается со всеми надетыми предметами. Бонус: +3% ко всем характеристикам героя — здоровье, мана, физическая и магическая атака, броня, сопротивление магии, регенерация, скорость атаки и передвижения, критические показатели и другие боевые характеристики.'));
    const action=el('button','cs-action',owned?(equipped?'Снять мантию':'Надеть мантию'):'');action.type='button';
    if(!owned)action.append(document.createTextNode('Купить за '),balanceTag('laurels',4_000,13));
    action.disabled=busy||(!owned&&data.laurels<4_000)||equipped;
    action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=owned?await request('/api/accessories/equip',{accessoryId:id,equipped:false}):await request('/api/accessories/buy',{accessoryId:id});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';else{if(typeof result.laurels==='number')data={...data!,laurels:result.laurels};if(Array.isArray(result.accessories))data={...data!,accessories:result.accessories.filter((v):v is string=>typeof v==='string')};if(Array.isArray(result.equippedAccessories)){data={...data!,equippedAccessories:result.equippedAccessories.filter((v):v is string=>typeof v==='string'),equippedAccessory:typeof result.equippedAccessory==='string'?result.equippedAccessory:null};try{localStorage.setItem('la-equipped-crystal-charms',JSON.stringify(data.equippedAccessories));}catch{/* optional visual cache */}}}busy=false;draw();})();});
    card.append(action);if(owned)card.append(el('div','cs-status',equipped?'Мантия надета':'Куплена, не надета'));grid.append(card);
  }
  grid.append(sectionHeading('01','Рамки профиля','Украшения для оформления профиля. Выбирай рамку и используй её отдельно от аксессуаров героя.'));
  for(const [itemIndex,item] of data.items.entries()){const card=el('article','cs-card');card.append(el('div','cs-step',String(itemIndex+1).padStart(2,'0')+' / '+String(data.items.length).padStart(2,'0')));const preview=el('div','cs-preview','LA');preview.style.setProperty('--frame-color',item.color);preview.style.setProperty('--frame-glow',item.glow);const owned=data.owned.includes(item.id);const equipped=data.equippedFrame===item.id;const name=el('div','cs-name',item.name);const desc=el('div','cs-desc',item.description);const action=el('button','cs-action',owned?(equipped?'Надето':'Надеть'):'');action.type='button';if(!owned)action.append(document.createTextNode('Купить за '),balanceTag('laurels',item.price,13));action.disabled=busy||(!owned&&data.laurels<item.price)||equipped;action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=owned?await request('/api/cosmetics/equip',{frameId:item.id}):await request('/api/cosmetics/buy',{frameId:item.id});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';else if(owned)data={...data!,equippedFrame:item.id};else if(typeof result.laurels==='number'&&Array.isArray(result.owned))data={...data!,laurels:result.laurels,owned:result.owned.filter((v):v is string=>typeof v==='string')};busy=false;draw();})();});card.append(preview,name,desc,el('div','cs-stats','Характеристики: '+cosmeticStatsLabel(item.id)),action);if(equipped)card.append(el('div','cs-status','Сейчас используется'));grid.append(card);}
  // Skin collection is rendered in its own top-level tab below.
  skinGrid.replaceChildren();
  const skinIntro=el('div','cs-section-head');
  skinIntro.append(el('div','cs-section-kicker','ОТДЕЛЬНАЯ КОЛЛЕКЦИЯ'),el('h2','cs-section-title','Облики героев'),el('p','cs-section-copy','Каждый герой имеет три цветовых облика. Открываются по порядку: Лазурный → Изумрудный → Багровый. Каждый уровень стоит 500 Лавров.'));
  skinGrid.append(skinIntro);
  for (const champion of CHAMPION_LIST) {
    const skins = SKINS[champion.id] ?? [];
    const owned = new Set([0, ...(data.ownedSkins?.[champion.id] ?? [])]);
    for (let index = 1; index < skins.length; index++) {
      const skin = skins[index]!;
      const tierColor = ['#64748b','#55b8ef','#57d6a0','#e36b83'][index] ?? '#64748b';
      const pct = index;
      const roleStats: Record<string,string> = {
        Tank: `Здоровье +${pct}%, физическая защита +${pct}%, магическая защита +${pct}%`,
        Fighter: `Физическая атака +${pct}%, здоровье +${pct/2}%, броня +${pct/2}%`,
        Mage: `Магическая сила +${pct}%, мана +${pct}%`,
        Battlemage: `Магическая сила +${pct}%, мана +${pct}%`,
        Assassin: `Физическая атака +${pct}%, критический шанс +${pct}%`,
        Marksman: `Скорость атаки +${pct}%, критический шанс +${pct}%`,
        Support: `Здоровье +${pct/2}%, защита +${pct/2}%, регенерация маны +${pct}%`,
        Skirmisher: `Физическая атака +${pct/2}%, скорость атаки +${pct}%, скорость передвижения +${pct/2}%`,
      };
      const card=el('article','cs-skin-card');
      const portrait=el('img','cs-skin-portrait') as HTMLImageElement;
      portrait.alt=championDisplayName(champion.id,champion.name)+' — '+skin.name;
      portrait.loading='lazy';
      portrait.style.setProperty('--skin-color',tierColor);
      portrait.style.setProperty('--skin-glow',tierColor+'88');
      portrait.src=`/portraits/${champion.id}.webp`;
      const info=el('div','cs-skin-info');
      info.append(el('div','cs-skin-title',championDisplayName(champion.id,champion.name)+' · '+skin.name),el('div','cs-skin-role','Роль: '+championRoleLabel(champion.role)),el('div','cs-desc',championBlurb(champion.blurb, champion.id)));
      card.append(portrait,info);
      const stats=index===0?'Без дополнительных характеристик.':roleStats[champion.role]??`Профильные характеристики +${pct}%`;
      card.append(el('div','cs-skin-stats','Бонусы: '+stats));
      const isOwned=owned.has(index), canUnlock=index>0&&owned.has(index-1);
      const equipped=(data.equippedSkins?.[champion.id]??0)===index;
      const action=el('button','cs-skin-action','') as HTMLButtonElement;
      action.type='button';
      if(index===0){action.textContent='Стандартный облик';action.disabled=true;}
      else if(isOwned){
        action.textContent=equipped?'Надет':'Надеть';action.disabled=busy||equipped;
        action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=await request('/api/skins/equip',{championId:champion.id,skinIndex:index});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Не удалось надеть облик.';else if(result.equippedSkins&&typeof result.equippedSkins==='object')data={...data!,equippedSkins:result.equippedSkins as Record<string,number>};busy=false;draw();})();});
      } else if(canUnlock){
        action.append(document.createTextNode('Купить за '),balanceTag('laurels',500,13));action.disabled=busy||data.laurels<500;
        action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=await request('/api/skins/buy',{championId:champion.id,skinIndex:index});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';else{if(typeof result.laurels==='number')data={...data!,laurels:result.laurels};if(result.ownedSkins&&typeof result.ownedSkins==='object')data={...data!,ownedSkins:result.ownedSkins as Record<string,number[]>};}busy=false;draw();})();});
      } else {action.textContent='Сначала откройте предыдущий цвет';action.disabled=true;}
      card.append(action);if(equipped)card.append(el('div','cs-status','Этот облик используется во всех режимах'));skinGrid.append(card);
    }
  }
  grid.append(sectionHeading('04','Кристаллы-обереги','Пять цветовых вариантов. Одновременно можно использовать только один оберег.'));
  for(const [gemIndex,gemInfo] of CRYSTAL_CHARM_VARIANTS.entries()){const card=el('article','cs-card');card.append(el('div','cs-step',String(gemIndex+1).padStart(2,'0')+' / 05'));const gem=el('div','cs-gem','◈');gem.style.setProperty('--gem-color',gemInfo.css);gem.style.setProperty('--gem-glow',gemInfo.glow);const owned=data.accessories.includes(gemInfo.accessoryId);const equipped=data.equippedAccessories.includes(gemInfo.accessoryId);card.append(gem,el('div','cs-name','Кристалл-оберег · '+gemInfo.name),el('div','cs-desc','Универсальный парящий кристалл с сияющим ореолом. Отображается на героях.'),el('div','cs-stats','Характеристики: '+cosmeticStatsLabel(null,[gemInfo.accessoryId])));const action=el('button','cs-action',owned?(equipped?'Снять':'Надеть'):'');action.type='button';if(!owned)action.append(document.createTextNode('Купить за '),balanceTag('laurels',accessoryPrice(gemInfo.accessoryId),13));action.disabled=busy||(!owned&&data.laurels<accessoryPrice(gemInfo.accessoryId));action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=owned?await request('/api/accessories/equip',{accessoryId:gemInfo.accessoryId,equipped:!equipped}):await request('/api/accessories/buy',{accessoryId:gemInfo.accessoryId});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';else{if(typeof result.laurels==='number')data={...data!,laurels:result.laurels};if(Array.isArray(result.accessories))data={...data!,accessories:result.accessories.filter((v):v is string=>typeof v==='string')};if(Array.isArray(result.equippedAccessories)){data={...data!,equippedAccessories:result.equippedAccessories.filter((v):v is string=>typeof v==='string'),equippedAccessory:typeof result.equippedAccessory==='string'?result.equippedAccessory:null};try{localStorage.setItem('la-equipped-crystal-charms',JSON.stringify(data.equippedAccessories));}catch{/* optional visual cache */}}}busy=false;draw();})();});card.append(action);if(owned)card.append(el('div','cs-status',equipped?'Куплен и надет':'Куплен, не надет'));grid.append(card);}
  grid.append(sectionHeading('04','Свечение героя','Небольшая цветная подсветка вокруг тела и у ног героя во время матча. Пять цветовых вариантов. Одновременно можно использовать только одно свечение.'));
  for(const [glowIndex,glowInfo] of HERO_GLOW_VARIANTS.entries()){const card=el('article','cs-card');card.append(el('div','cs-step',String(glowIndex+1).padStart(2,'0')+' / 05'));const preview=el('div','cs-preview','✦');preview.style.setProperty('--frame-color',glowInfo.css);preview.style.setProperty('--frame-glow',glowInfo.glow);preview.style.color=glowInfo.css;const owned=data.accessories.includes(glowInfo.accessoryId);const equipped=data.equippedAccessories.includes(glowInfo.accessoryId);card.append(preview,el('div','cs-name','Свечение героя · '+glowInfo.name),el('div','cs-desc','Окрашивает самого героя мягким '+glowInfo.name.toLowerCase()+' сиянием и подсветкой вокруг него. Эффект виден во время матча.'),el('div','cs-stats','Характеристики: '+cosmeticStatsLabel(null,[glowInfo.accessoryId])));const action=el('button','cs-action',owned?(equipped?'Снять свечение':'Надеть'):'');action.type='button';if(!owned)action.append(document.createTextNode('Купить за '),balanceTag('laurels',accessoryPrice(glowInfo.accessoryId),13));action.disabled=busy||(!owned&&data.laurels<accessoryPrice(glowInfo.accessoryId));action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{const result=owned?await request('/api/accessories/equip',{accessoryId:glowInfo.accessoryId,equipped:!equipped}):await request('/api/accessories/buy',{accessoryId:glowInfo.accessoryId});if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';else{if(typeof result.laurels==='number')data={...data!,laurels:result.laurels};if(Array.isArray(result.accessories))data={...data!,accessories:result.accessories.filter((v):v is string=>typeof v==='string')};if(Array.isArray(result.equippedAccessories)){data={...data!,equippedAccessories:result.equippedAccessories.filter((v):v is string=>typeof v==='string'),equippedAccessory:typeof result.equippedAccessory==='string'?result.equippedAccessory:null};try{localStorage.setItem('la-equipped-crystal-charms',JSON.stringify(data.equippedAccessories));}catch{/* optional visual cache */}}}busy=false;draw();})();});card.append(action);if(owned)card.append(el('div','cs-status',equipped?'Куплено и надето':'Куплено, не надето'));grid.append(card);}

  grid.append(sectionHeading('05','Украшения героя','Девять отдельных видов украшений. В каждом виде — пять цветовых вариантов. Выбери один предмет из этой категории.'));
  for(const [familyIndex,family] of HERO_ORNAMENT_FAMILIES.entries()){
    grid.append(sectionHeading('04.'+(familyIndex+1),family.title,family.description+' Доступны пять цветовых вариантов.'));
    const variants=HERO_ORNAMENT_VARIANTS.filter(item=>item.family===family.key);
    for(const [variantIndex,item] of variants.entries()){
      const card=el('article','cs-card');card.append(el('div','cs-step',String(variantIndex+1).padStart(2,'0')+' / 05'));
      const preview=el('div','cs-preview',item.icon);preview.style.setProperty('--frame-color',item.css);preview.style.setProperty('--frame-glow',item.glow);preview.style.color=item.css;
      const owned=data.accessories.includes(item.accessoryId);const equipped=data.equippedAccessories.includes(item.accessoryId);
      card.append(preview,el('div','cs-name',item.tier+' · '+family.title),el('div','cs-desc',family.description+' Цветовой вариант: '+item.tier+'.'),el('div','cs-stats','Характеристики: '+cosmeticStatsLabel(null,[item.accessoryId])));
      const action=el('button','cs-action',owned?(equipped?'Снять':'Надеть'):'');action.type='button';
      if(!owned)action.append(document.createTextNode('Купить за '),balanceTag('laurels',accessoryPrice(item.accessoryId),13));
      action.disabled=busy||(!owned&&data.laurels<accessoryPrice(item.accessoryId))||equipped;
      action.addEventListener('click',()=>{if(busy)return;busy=true;error.textContent='';draw();void(async()=>{
        const result=owned?await request('/api/accessories/equip',{accessoryId:item.accessoryId,equipped:true}):await request('/api/accessories/buy',{accessoryId:item.accessoryId});
        if(!result||typeof result.error==='string')error.textContent=typeof result?.error==='string'?result.error:'Сервер не ответил.';
        else{if(typeof result.laurels==='number')data={...data!,laurels:result.laurels};
          if(Array.isArray(result.accessories))data={...data!,accessories:result.accessories.filter((v):v is string=>typeof v==='string')};
          if(Array.isArray(result.equippedAccessories)){data={...data!,equippedAccessories:result.equippedAccessories.filter((v):v is string=>typeof v==='string'),equippedAccessory:typeof result.equippedAccessory==='string'?result.equippedAccessory:null};try{localStorage.setItem('la-equipped-crystal-charms',JSON.stringify(data.equippedAccessories));}catch{/* optional visual cache */}}
        }busy=false;draw();
      })();});card.append(action);if(owned)card.append(el('div','cs-status',equipped?'Сейчас используется':'Куплено, не надето'));grid.append(card);
    }
  }


 }
 void request('/api/cosmetics').then(raw=>{if(!root.isConnected)return;if(!raw||!Array.isArray(raw.items)||typeof raw.laurels!=='number'||typeof raw.embers!=='number'){error.textContent='Не удалось загрузить товары.';return;}data={laurels:raw.laurels,embers:raw.embers,owned:Array.isArray(raw.owned)?raw.owned.filter((v):v is string=>typeof v==='string'):[],equippedFrame:typeof raw.equippedFrame==='string'?raw.equippedFrame:null,accessories:Array.isArray(raw.accessories)?raw.accessories.filter((v):v is string=>typeof v==='string'):[],equippedAccessory:typeof raw.equippedAccessory==='string'?raw.equippedAccessory:null,equippedAccessories:Array.isArray(raw.equippedAccessories)?raw.equippedAccessories.filter((v):v is string=>typeof v==='string'):(typeof raw.equippedAccessory==='string'?[raw.equippedAccessory]:[]),items:raw.items as FrameItem[],ownedSkins:raw.ownedSkins&&typeof raw.ownedSkins==='object'?raw.ownedSkins as Record<string,number[]>:{},equippedSkins:raw.equippedSkins&&typeof raw.equippedSkins==='object'?raw.equippedSkins as Record<string,number>:{}};try{localStorage.setItem('la-equipped-crystal-charms',JSON.stringify(data.equippedAccessories));}catch{/* optional visual cache */}draw();});
 return close;
}
