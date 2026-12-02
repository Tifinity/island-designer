import { emitter } from './emitter';

export const mapSlots = [0, 1, 2] as const;
export type MapSlot = typeof mapSlots[number];
const activeKey = 'island-designer:active-map';
const legacyKey = 'autosave';
const mapKey = (slot: MapSlot) => `island-designer:map:${slot + 1}`;
let activeSlot: MapSlot = 0;

export function getActiveMapSlot() {
  return activeSlot;
}

export function readMapSlot(slot = activeSlot): string | null {
  try {
    return localStorage.getItem(mapKey(slot)) ?? (slot === 0 ? localStorage.getItem(legacyKey) : null);
  } catch {
    return null;
  }
}

export function restoreMapSlots() {
  try {
    const legacy = localStorage.getItem(legacyKey);
    if (legacy && !localStorage.getItem(mapKey(0))) {
      localStorage.setItem(mapKey(0), legacy);
      localStorage.removeItem(legacyKey);
    }
    const previous = mapSlots.find((slot) => String(slot) === localStorage.getItem(activeKey));
    activeSlot = previous !== undefined && readMapSlot(previous)
      ? previous
      : mapSlots.find((slot) => readMapSlot(slot)) ?? 0;
  } catch {
    // The legacy save can still be read when storage has no room to migrate it.
    activeSlot = mapSlots.find((slot) => readMapSlot(slot)) ?? 0;
  }
}

export function writeMapSlot(json: string, slot = activeSlot): boolean {
  try {
    localStorage.setItem(mapKey(slot), json);
    if (slot === 0) localStorage.removeItem(legacyKey);
  } catch {
    return false;
  }
  emitter.emit('mapSlotsChanged');
  return true;
}

export function activateMapSlot(slot: MapSlot): boolean {
  try {
    localStorage.setItem(activeKey, String(slot));
  } catch {
    return false;
  }
  activeSlot = slot;
  emitter.emit('mapSlotsChanged');
  return true;
}

export function clearMapSlot() {
  try {
    localStorage.removeItem(mapKey(activeSlot));
    if (activeSlot === 0) localStorage.removeItem(legacyKey);
  } finally {
    emitter.emit('mapSlotsChanged');
  }
}
