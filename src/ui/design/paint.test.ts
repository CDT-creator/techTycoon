import { describe, expect, it } from 'vitest';
import { catalog } from '../../design/catalog';
import { newPhone } from '../../design/defaults';
import { distance, materialsOf, named, paint, partners, remake } from './paint';

const phone = newPhone();

describe('paint', () => {
  it('takes the camera plate along with the back', () => {
    const d = paint('back', '#182c52')(phone);
    expect(d.back.colour).toBe('#182c52');
    expect(d.camera.colour).toBe('#182c52');
    expect(d.camera.ring).toBe(phone.camera.ring);
  });
  it('takes keys and rings along with the frame', () => {
    const d = paint('frame', '#d6d8db')(phone);
    expect(d.details.keyColour).toBe('#d6d8db');
    expect(d.camera.ring).toBe('#d6d8db');
  });
  it('leaves parts that were given a colour of their own', () => {
    const own = { ...phone, camera: { ...phone.camera, colour: '#17181a' as const } };
    expect(paint('back', '#182c52')(own).camera.colour).toBe('#17181a');
  });
});

describe('remake', () => {
  it('always ends with a finish the material can take', () => {
    for (const part of ['frame', 'back'] as const)
      for (const m of materialsOf(part))
        expect(m.finishes).toContain(remake(part, m.id)(phone)[part].finish);
  });
  it('shows wood and brass in their own colour', () => {
    expect(remake('back', 'walnut')(phone).back.colour).toBe('#614230');
    expect(remake('frame', 'brass')(phone).frame.colour).toBe('#bf9640');
    // An orange phone is not a reason for golden steel.
    const orange = paint('frame', '#f2663c')(phone);
    expect(remake('frame', 'steel')(orange).frame.colour).toBe('#d6d8db');
  });
  it('keeps the colour on what can be painted, or finds the nearest', () => {
    const own = paint('back', '#8c1329')(phone);
    for (const id of ['plasticRibbed', 'glassTough', 'ceramic', 'aluminium', 'wool'])
      expect(remake('back', id)(own).back.colour).toBe('#8c1329');
    expect(remake('back', 'leather')(own).back.colour).toBe('#521620');
    expect(remake('back', 'slate')(own).back.colour).toBe('#5d646d');
    const navy = paint('back', '#182c52')(phone);
    expect(remake('back', 'leather')(navy).back.colour).toBe('#182c52');
  });
  it('leaves the paint alone when the material stays', () => {
    const own = paint('back', '#123456')(phone);
    expect(remake('back', own.back.material)(own)).toBe(own);
  });
});

describe('colours', () => {
  it('lists what suits first, then the one in use', () => {
    const list = named(['#614230', '#5d3b2a'], '#1d4dd1').map((c) => c.name);
    expect(list).toEqual(['Walnut', 'Cocoa', 'Cobalt']);
    expect(named(['#614230'], '#123456').map((c) => c.name)).toEqual(['Walnut']);
  });
  it('offers partners from the chart that can be told apart', () => {
    for (const { hex } of catalog.colours) {
      const found = partners(hex);
      expect(found.length).toBeGreaterThan(2);
      for (const p of found) expect(distance(p, hex)).toBeGreaterThan(60);
    }
  });
});
