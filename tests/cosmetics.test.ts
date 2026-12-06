import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AccountRegistry, selfAccount } from '../server/accounts';
import { COSMETIC_FRAMES } from '../server/cosmetics';
import { HERO_ORNAMENT_VARIANTS } from '../src/game/hero_ornaments';
import { CHAMPION_LIST } from '../src/sim/content/champions';

const dirs:string[]=[];
function file(){const dir=mkdtempSync(path.join(tmpdir(),'la-cosmetics-'));dirs.push(dir);return path.join(dir,'accounts.json');}
afterEach(()=>{for(const dir of dirs.splice(0))rmSync(dir,{recursive:true,force:true});});
function account(registry:AccountRegistry){const result=registry.register('FrameHero','a good password','',100);if(!result.ok)throw new Error(result.error);return result.value;}

describe('cosmetic frames',()=>{
 it('has unique, priced, cosmetic-only frame entries',()=>{
  expect(new Set(COSMETIC_FRAMES.map(x=>x.id)).size).toBe(COSMETIC_FRAMES.length);
  expect(COSMETIC_FRAMES.every(x=>x.price>0&&x.color.startsWith('#'))).toBe(true);
 });
 it('charges the server-owned price, persists ownership and equips only owned frames',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,1000,null);
  const item=COSMETIC_FRAMES[0]!;const bought=registry.buyFrame(player.id,item.id);
  expect(bought).toEqual({ok:true,value:1000-item.price});
  expect(registry.equipFrame(player.id,item.id)).toBe(true);
  expect(registry.equipFrame(player.id,'frame_not_owned')).toBe(false);
  const reloaded=new AccountRegistry(pathToFile);const self=selfAccount(reloaded.findById(player.id)!);
  expect(self.cosmetics).toContain(item.id);expect(self.equippedFrame).toBe(item.id);
  expect(self.laurels).toBe(1000-item.price);
 });
 it('refuses repeat purchases and purchases above the balance',()=>{
  const registry=new AccountRegistry(file());const player=account(registry);
  const item=COSMETIC_FRAMES.at(-1)!;
  expect(registry.buyFrame(player.id,item.id)).toEqual({ok:false,error:'not_enough_laurels'});
  registry.seedLaurels(player.id,item.price,null);
  expect(registry.buyFrame(player.id,item.id)).toEqual({ok:true,value:0});
  expect(registry.buyFrame(player.id,item.id)).toEqual({ok:false,error:'already_owned'});
 });
});


describe('champion skin unlocks', () => {
 it('opens each hero skin in order for 500 Laurels and persists ownership', () => {
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  const champion=CHAMPION_LIST[0]!;
  registry.seedLaurels(player.id,1500,null);
  expect(registry.buySkin(player.id,champion.id,2)).toEqual({ok:false,error:'previous_tier_required'});
  expect(registry.buySkin(player.id,champion.id,1)).toEqual({ok:true,value:1000});
  expect(registry.buySkin(player.id,champion.id,1)).toEqual({ok:false,error:'already_owned'});
  expect(registry.buySkin(player.id,champion.id,2)).toEqual({ok:true,value:500});
  expect(registry.buySkin(player.id,champion.id,3)).toEqual({ok:true,value:0});
  const reloaded=new AccountRegistry(pathToFile);
  expect(reloaded.ownedSkins(player.id)[champion.id]).toEqual([0,1,2,3]);
  expect(reloaded.buySkin(player.id,champion.id,4)).toEqual({ok:false,error:'not_for_sale'});
 });
 it('keeps skin ownership separate for every champion', () => {
  const registry=new AccountRegistry(file());const player=account(registry);
  registry.seedLaurels(player.id,1000,null);
  const [first,second]=CHAMPION_LIST;
  expect(first).toBeDefined();expect(second).toBeDefined();
  expect(registry.buySkin(player.id,first!.id,1).ok).toBe(true);
  expect(registry.ownedSkins(player.id)[second!.id]).toEqual([0]);
 });
});

describe('crystal accessory variants',()=>{
 const variants=['bronze','azure','emerald','crimson','royal'] as const;
 const ids=variants.map((variant)=>'crystal_charm_'+variant);
 it('sells each of the five separate accessories for one laurel and persists ownership',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,6_000,null);
  let balance=6_000;
  for(let i=0;i<ids.length;i++){
   balance-=[600,900,1_200,1_500,1_800][i]!;
   expect(registry.buyAccessory(player.id,ids[i]!)).toEqual({ok:true,value:balance});
  }
  const reloaded=new AccountRegistry(pathToFile);const self=selfAccount(reloaded.findById(player.id)!);
  expect(self.accessories).toEqual(ids);
  expect(self.equippedAccessories).toEqual([ids.at(-1)]);
  expect(self.laurels).toBe(0);
 });
 it('allows only one charm from the charm category at a time',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,6_000,null);
  for(const id of ids)expect(registry.buyAccessory(player.id,id).ok).toBe(true);
  expect(registry.equipAccessory(player.id,ids[0]!,true)).toBe(true);
  const self=selfAccount(new AccountRegistry(pathToFile).findById(player.id)!);
  expect(self.equippedAccessories).toEqual([ids[0]]);
  expect(self.equippedAccessory).toBe(ids[0]);
  expect(self.laurels).toBe(0);
 });
 it('refuses unknown, duplicate and unaffordable purchases',()=>{
  const registry=new AccountRegistry(file());const player=account(registry);
  expect(registry.buyAccessory(player.id,'unknown')).toEqual({ok:false,error:'not_for_sale'});
  expect(registry.buyAccessory(player.id,ids[0]!)).toEqual({ok:false,error:'not_enough_laurels'});
  registry.seedLaurels(player.id,600,null);
  expect(registry.buyAccessory(player.id,ids[0]!)).toEqual({ok:true,value:0});
  expect(registry.buyAccessory(player.id,ids[0]!)).toEqual({ok:false,error:'already_owned'});
  expect(registry.equipAccessory(player.id,'not_owned')).toBe(false);
 });
 it('migrates the former single charm to the azure accessory without losing ownership',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,1,null);
  const state=registry.findById(player.id)!;
  state.accessories=['crystal_charm'];state.equippedAccessory='crystal_charm';
  // Persist the legacy shape through a fresh registry's normal account file.
  const legacyFile=path.join(path.dirname(pathToFile),'legacy.json');
    writeFileSync(legacyFile,JSON.stringify({accounts:[state],names:[[state.fold,state.id]]}));
  const migrated=new AccountRegistry(legacyFile);const self=selfAccount(migrated.findById(player.id)!);
  expect(self.accessories).toEqual(['crystal_charm_azure']);
  expect(self.equippedAccessories).toEqual(['crystal_charm_azure']);
 });
});


describe('standalone hero glow cosmetics',()=>{
 const ids=['hero_glow_bronze','hero_glow_azure','hero_glow_emerald','hero_glow_crimson','hero_glow_royal'];
 it('sells five glow colors and keeps one equipped per category alongside one charm',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,6_600,null);
  let balance=6_600;
  for(const [i,id] of ids.entries()){balance-=[600,900,1_200,1_500,1_800][i]!;expect(registry.buyAccessory(player.id,id)).toEqual({ok:true,value:balance});}
  balance-=600;
  expect(registry.buyAccessory(player.id,'crystal_charm_bronze')).toEqual({ok:true,value:balance});
  const self=selfAccount(new AccountRegistry(pathToFile).findById(player.id)!);
  expect(self.accessories).toEqual([...ids,'crystal_charm_bronze']);
  expect(self.equippedAccessories).toEqual([ids.at(-1),'crystal_charm_bronze']);
  expect(self.laurels).toBe(0);
 });
 it('switches a glow without changing the equipped charm',()=>{
  const registry=new AccountRegistry(file());const player=account(registry);
  registry.seedLaurels(player.id,7_000,null);
  for(const id of [...ids,'crystal_charm_bronze'])registry.buyAccessory(player.id,id);
  expect(registry.equipAccessory(player.id,ids[1]!,true)).toBe(true);
  const self=selfAccount(registry.findById(player.id)!);
  expect(self.equippedAccessories).toEqual(['crystal_charm_bronze','hero_glow_azure']);
 });
});


describe('hero ornament cosmetics',()=>{
 it('sells all fifteen new accessory variants and keeps the ornament slot exclusive',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  const added=HERO_ORNAMENT_VARIANTS.filter(item=>['dragon_eye','bastion','wind_compass'].includes(item.family));
  expect(added).toHaveLength(15);registry.seedLaurels(player.id,18_000,null);
  for(const item of added)expect(registry.buyAccessory(player.id,item.accessoryId).ok).toBe(true);
  const self=selfAccount(new AccountRegistry(pathToFile).findById(player.id)!);
  expect(self.accessories.filter(id=>added.some(item=>item.accessoryId===id))).toHaveLength(15);
  expect(self.equippedAccessories).toHaveLength(1);
  expect(self.equippedAccessories[0]).toBe(added.at(-1)!.accessoryId);
 });
 it('defines nine ornament families in five matching palette tiers',()=>{
  expect(HERO_ORNAMENT_VARIANTS).toHaveLength(45);
  expect(new Set(HERO_ORNAMENT_VARIANTS.map(item=>item.accessoryId)).size).toBe(45);
  expect(new Set(HERO_ORNAMENT_VARIANTS.map(item=>item.family)).size).toBe(9);
  expect(new Set(HERO_ORNAMENT_VARIANTS.map(item=>item.tier)).size).toBe(5);
 });
 it('allows only one ornament to be equipped at a time',()=>{
  const registry=new AccountRegistry(file());const player=account(registry);registry.seedLaurels(player.id,1_500,null);
  const first=HERO_ORNAMENT_VARIANTS[0]!;const second=HERO_ORNAMENT_VARIANTS[1]!;
  expect(registry.buyAccessory(player.id,first.accessoryId).ok).toBe(true);
  expect(registry.buyAccessory(player.id,second.accessoryId).ok).toBe(true);
  expect(selfAccount(registry.findById(player.id)!).equippedAccessories).toEqual([second.accessoryId]);
 });
});
