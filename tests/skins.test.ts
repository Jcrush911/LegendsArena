// Skins gate: every champion covered, role bonuses applied, carried across the
// wire in the identity block, and never visible to Policies.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildSnapshot } from '../server/snapshot';
import { starOrchard } from '../server/star_orchard';
import { ClientWorld } from '../src/net/client_world';
import { CHAMPION_LIST } from '../src/sim/content/champions';
import { instantiateChampion, type ChampionTemplate } from '../src/render/champions/assets';
import { CHAMPION_VISUALS } from '../src/render/champions/manifest';
import { buildChampionMesh } from '../src/render/champion_shapes';
import { clampSkin, SKINS } from '../src/sim/content/skins';
import { buildObservation } from '../src/sim/observe';
import { Sim } from '../src/sim/sim';

describe('skin content', () => {
  it('every champion has at least four skins, standard free first, unique names', () => {
    for (const c of CHAMPION_LIST) {
      const list = SKINS[c.id];
      expect(list, c.id).toBeDefined();
      expect(list!.length, c.id).toBeGreaterThanOrEqual(4);
      expect(list![0]!.body, `${c.id} default body`).toBeNull();
      const names = list!.map((s) => s.name);
      expect(new Set(names).size, `${c.id} skin names`).toBe(names.length);
    }
  });

  it('every champion wears the shared Azure, Emerald and Crimson skin tiers', () => {
    for (const c of CHAMPION_LIST) {
      const list = SKINS[c.id]!;
      expect(list[1]!.name, c.id).toBe('Лазурный');
      expect(list[2]!.name, c.id).toBe('Изумрудный');
      expect(list[3]!.name, c.id).toBe('Багровый');
      expect(list.slice(1).map((skin) => skin.body), c.id).toEqual([0x2788c7, 0x218c62, 0x9d3048]);
      expect(list.slice(1).map((skin) => skin.accent), c.id).toEqual([0x9fe4ff, 0x9affcf, 0xffa0b2]);
    }
  });

  it('every procedural champion figure uses the selected skin body color', () => {
    for (const c of CHAMPION_LIST) {
      for (let skin = 1; skin < SKINS[c.id]!.length; skin += 1) {
        const body = SKINS[c.id]![skin]!.body!;
        const figure = buildChampionMesh(c.id, 0x4a7dd6, skin);
        const colors: number[] = [];
        figure.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (!mesh.isMesh) return;
          for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
            const colored = material as THREE.MeshLambertMaterial;
            if (colored.color) colors.push(colored.color.getHex());
          }
        });
        expect(colors, `${c.id} skin ${skin}`).toContain(body);
      }
    }
  });

  it('every rigged champion applies the selected skin to its GLB body materials', () => {
    for (const c of CHAMPION_LIST) {
      const def = CHAMPION_VISUALS[c.id];
      if (!def) continue;
      for (let skin = 1; skin < SKINS[c.id]!.length; skin += 1) {
        const scene = new THREE.Group();
        const probe = new THREE.Mesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshLambertMaterial({ color: 0xffffff }),
        );
        probe.name = 'SkinBodyProbe';
        scene.add(probe);
        const template = {
          def,
          scene,
          clips: new Map(),
          scale: 1,
          groundY: 0,
          props: new Map(),
        } as ChampionTemplate;
        const visual = instantiateChampion(c.id, template, 0x4a7dd6, skin, { ring: false });
        let applied: number | null = null;
        visual.root.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (mesh.name !== 'SkinBodyProbe' || !mesh.isMesh) return;
          const material = mesh.material as THREE.MeshLambertMaterial;
          applied = material.color.getHex();
        });
        expect(applied, `${c.id} rigged skin ${skin}`).not.toBeNull();
        const actualHsl = { h: 0, s: 0, l: 0 };
        const expectedHsl = { h: 0, s: 0, l: 0 };
        new THREE.Color(applied!).getHSL(actualHsl);
        new THREE.Color(SKINS[c.id]![skin]!.body!).getHSL(expectedHsl);
        expect(actualHsl.h, `${c.id} skin ${skin} hue`).toBeCloseTo(expectedHsl.h, 1);
      }
    }
  });

  it('rigged skin recolors preserve contrast between source materials', () => {
    const def = CHAMPION_VISUALS.korrath!;
    const scene = new THREE.Group();
    const light = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xd8d8d8 }));
    const dark = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x555555 }));
    light.name = 'ArmorLight';
    dark.name = 'ArmorDark';
    scene.add(light, dark);
    const template = {
      def, scene, clips: new Map(), scale: 1, groundY: 0, props: new Map(),
    } as ChampionTemplate;
    const visual = instantiateChampion('korrath', template, 0x4a7dd6, 1, { ring: false });
    const values: number[] = [];
    visual.root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.name !== 'ArmorLight' && mesh.name !== 'ArmorDark') return;
      const material = mesh.material as THREE.MeshLambertMaterial;
      values.push(material.color.getHex());
    });
    expect(values).toHaveLength(2);
    expect(values[0]).not.toBe(values[1]);
  });

  it('clampSkin rejects out-of-range and junk indices', () => {
    expect(clampSkin('korrath', 1)).toBe(1);
    expect(clampSkin('korrath', 99)).toBe(0);
    expect(clampSkin('korrath', -1)).toBe(0);
    expect(clampSkin('korrath', 1.5)).toBe(0);
    expect(clampSkin('korrath', 'x')).toBe(0);
    expect(clampSkin('nobody', 1)).toBe(0);
  });
});

describe('skins in the sim and on the wire', () => {
  it('addChampion stores the clamped skin', () => {
    const sim = new Sim(5);
    const a = sim.addChampion(0, { x: 75, z: 75 }, 'vesk', 2);
    const b = sim.addChampion(0, { x: 77, z: 75 }, 'vesk', 99);
    expect(a.skin).toBe(2);
    expect(b.skin).toBe(0);
  });


  it('applies role-shaped bonuses that grow from Azure through Crimson', () => {
    const cases = [
      { role: 'Tank', check: (u: ReturnType<Sim['addChampion']>) => u.stats.armor },
      { role: 'Fighter', check: (u: ReturnType<Sim['addChampion']>) => u.stats.ad },
      { role: 'Mage', check: (u: ReturnType<Sim['addChampion']>) => u.stats.ap },
      { role: 'Assassin', check: (u: ReturnType<Sim['addChampion']>) => u.stats.critChance ?? 0 },
      { role: 'Marksman', check: (u: ReturnType<Sim['addChampion']>) => u.stats.attackSpeed },
      { role: 'Support', check: (u: ReturnType<Sim['addChampion']>) => u.stats.manaRegen },
      { role: 'Skirmisher', check: (u: ReturnType<Sim['addChampion']>) => u.moveSpeed },
    ] as const;
    for (const item of cases) {
      const champ = CHAMPION_LIST.find((c) => c.role === item.role);
      if (!champ) continue;
      const sim = new Sim(5);
      const standard = sim.addChampion(0, { x: 75, z: 75 }, champ.id, 0);
      const azure = sim.addChampion(0, { x: 77, z: 75 }, champ.id, 1);
      const emerald = sim.addChampion(0, { x: 79, z: 75 }, champ.id, 2);
      const crimson = sim.addChampion(0, { x: 81, z: 75 }, champ.id, 3);
      expect(item.check(azure), item.role).toBeGreaterThan(item.check(standard));
      expect(item.check(emerald), item.role).toBeGreaterThan(item.check(azure));
      expect(item.check(crimson), item.role).toBeGreaterThan(item.check(emerald));
    }
  });

  it('the snapshot ships the skin once, in the identity block', () => {
    const sim = new Sim(5);
    const a = sim.addChampion(0, { x: 75, z: 75 }, 'rhoka', 1);
    const known = new Set<number>();
    const first = buildSnapshot(sim, 0, a.id, known, []);
    if (first.t !== 'snap') throw new Error('expected snap');
    const firstRow = first.units.find((u) => u.i === a.id)!;
    expect(firstRow.sk).toBe(1);
    const second = buildSnapshot(sim, 0, a.id, known, []);
    if (second.t !== 'snap') throw new Error('expected snap');
    const secondRow = second.units.find((u) => u.i === a.id)!;
    expect(secondRow.sk).toBeUndefined();
  });

  it('the client mirror applies the skin', () => {
    const world = new ClientWorld(() => undefined, starOrchard().map);
    world.applyServer({
      t: 'snap',
      time: 1,
      units: [{ i: 9, x: 10, z: 10, h: 100, m: 100, k: 'champion', t: 0, c: 'maera', sk: 2 }],
      gone: [],
      projectiles: [],
      zones: [],
      self: null,
      events: [],
      winner: null,
    });
    expect(world.units.get(9)!.skin).toBe(2);
  });

  it('the Policy observation never exposes the skin', () => {
    const sim = new Sim(5);
    const a = sim.addChampion(0, { x: 75, z: 75 }, 'torv', 1);
    const obs = buildObservation(sim, a.id)!;
    expect('skin' in obs.self).toBe(false);
    for (const u of obs.units) expect('skin' in u).toBe(false);
  });
});
