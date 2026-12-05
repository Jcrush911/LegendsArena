import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AccountRegistry, selfAccount } from '../server/accounts';
import { COSMETIC_FRAMES } from '../server/cosmetics';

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

describe('universal crystal accessory',()=>{
 it('charges one laurel, equips the accessory and persists ownership',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,3,null);
  expect(registry.buyAccessory(player.id,'crystal_charm')).toEqual({ok:true,value:2});
  expect(registry.equipAccessory(player.id,'crystal_charm')).toBe(true);
  const self=selfAccount(new AccountRegistry(pathToFile).findById(player.id)!);
  expect(self.accessories).toContain('crystal_charm');expect(self.equippedAccessory).toBe('crystal_charm');expect(self.laurels).toBe(2);
 });
 it('saves any of the five frame-matched variants without changing currency',()=>{
  const pathToFile=file();const registry=new AccountRegistry(pathToFile);const player=account(registry);
  registry.seedLaurels(player.id,1,null);registry.buyAccessory(player.id,'crystal_charm');
  for(const variant of ['bronze','azure','emerald','crimson','royal']){
   expect(registry.setCrystalCharmVariant(player.id,variant)).toBe(true);
   const saved=new AccountRegistry(pathToFile).findById(player.id)!;
   expect(saved.crystalCharmVariant).toBe(variant);
   expect(saved.laurels).toBe(0);
  }
  expect(registry.setCrystalCharmVariant(player.id,'unknown')).toBe(false);
 });
 it('refuses unknown, duplicate and unaffordable purchases',()=>{
  const registry=new AccountRegistry(file());const player=account(registry);
  expect(registry.buyAccessory(player.id,'unknown')).toEqual({ok:false,error:'not_for_sale'});
  expect(registry.buyAccessory(player.id,'crystal_charm')).toEqual({ok:false,error:'not_enough_laurels'});
  registry.seedLaurels(player.id,1,null);
  expect(registry.buyAccessory(player.id,'crystal_charm')).toEqual({ok:true,value:0});
  expect(registry.buyAccessory(player.id,'crystal_charm')).toEqual({ok:false,error:'already_owned'});
  expect(registry.equipAccessory(player.id,'not_owned')).toBe(false);
 });
});
