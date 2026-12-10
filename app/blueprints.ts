import paper from 'paper';

import { MapAnnotation, readAnnotations, translateAnnotation } from './annotations';
import { layerDefinition, getDrawingPriority } from './layerDefinition';
import { getMapVersion, type MapVersion } from './mapState';
import { pathDefinition } from './pathDefinition';
import { styleDrawingPath } from './paint';
import type { Region } from './regionEdit';
import { mirrorConstructionType } from './tools/construction';
import { getObjectDefinition } from './ui/createObject';

type BlueprintObject = {
  category: string;
  type: string;
  x: number;
  y: number;
};

export type Blueprint = {
  id: string;
  name: string;
  width: number;
  height: number;
  mapVersion: MapVersion;
  paths: { key: string; data: string }[];
  objects: BlueprintObject[];
  annotations?: MapAnnotation[];
};

const storageKey = 'island-designer:blueprints:v1';
const terrainKeys = ['sand', 'rock', 'level1', 'level2', 'level3'];
const pathOptions = { insert: false };

export function readBlueprints(): Blueprint[] {
  try {
    const entries = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(entries)) return [];
    return entries.filter((entry) => typeof entry?.id === 'string' && typeof entry.name === 'string' &&
      Number.isInteger(entry.width) && entry.width > 0 && Number.isInteger(entry.height) && entry.height > 0 &&
      (entry.mapVersion === 1 || entry.mapVersion === 2) && Array.isArray(entry.paths) && Array.isArray(entry.objects));
  } catch {
    return [];
  }
}

function writeBlueprints(entries: Blueprint[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function saveBlueprint(name: string, region: Region) {
  const origin = region.bounds.topLeft;
  const blueprint: Blueprint = {
    id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
    name,
    width: region.bounds.width,
    height: region.bounds.height,
    mapVersion: getMapVersion(),
    paths: region.paths.map(({ key, slice }) => {
      const local = slice.clone(pathOptions) as paper.PathItem;
      local.translate(origin.multiply(-1));
      return { key, data: local.pathData };
    }),
    objects: region.objects.map(({ data: { category, type }, position }) => {
      const { x, y } = position.subtract(origin);
      return { category, type, x, y };
    }),
    ...(region.annotations.length ? {
      annotations: region.annotations.map((annotation) => translateAnnotation(annotation, origin.multiply(-1))),
    } : {}),
  };
  return writeBlueprints([...readBlueprints(), blueprint]);
}

export function deleteBlueprint(id: string) {
  return writeBlueprints(readBlueprints().filter((entry) => entry.id !== id));
}

export function updateBlueprint(original: Blueprint, draft: Blueprint) {
  const entries = readBlueprints();
  const index = entries.findIndex(({ id }) => id === original.id);
  if (index < 0 || JSON.stringify(entries[index]) !== JSON.stringify(original)) return false;
  entries[index] = draft;
  return writeBlueprints(entries);
}

export function mirrorBlueprint(blueprint: Blueprint, horizontal: boolean, vertical: boolean): Blueprint {
  if (!horizontal && !vertical) return blueprint;
  const { width, height } = blueprint;
  const center = new paper.Point(width / 2, height / 2);
  const paths = blueprint.paths.map(({ key, data }) => {
    const path = new paper.CompoundPath({ pathData: data, insert: false, applyMatrix: true });
    path.scale(horizontal ? -1 : 1, vertical ? -1 : 1, center);
    return { key, data: path.pathData };
  });
  const objects = blueprint.objects.map((object) => {
    const definition = getObjectDefinition(object);
    if (!definition) return object;
    const { category, type, x, y } = object;
    const mirroredType = category === 'construction' ? mirrorConstructionType(type, horizontal, vertical) : type;
    const size = getObjectDefinition({ category, type: mirroredType }).size;
    const centerX = x + definition.size.width / 2;
    const centerY = y + definition.size.height / 2;
    return {
      category,
      type: mirroredType,
      x: (horizontal ? width - centerX : centerX) - size.width / 2,
      y: (vertical ? height - centerY : centerY) - size.height / 2,
    };
  });
  const annotations = readAnnotations(blueprint.annotations, width, height).map((annotation) => ({
    ...annotation,
    x: horizontal ? width - annotation.x - annotation.width : annotation.x,
    y: vertical ? height - annotation.y - annotation.height : annotation.y,
  }));
  return { ...blueprint, paths, objects, ...(blueprint.annotations && { annotations }) };
}

function mergeTerrain(paths: Map<string, paper.PathItem>) {
  return terrainKeys.reduce<paper.PathItem>((land, key) => {
    const part = paths.get(key);
    return part ? land.unite(part, pathOptions) : land;
  }, new paper.Path(pathOptions));
}

function adaptTerrain(paths: Map<string, paper.PathItem>, bounds: paper.Rectangle, target: MapVersion) {
  const water = paths.get('water');
  if (target === 2) {
    const base = new paper.Path.Rectangle({ rectangle: bounds, insert: false });
    const ocean = base.subtract(mergeTerrain(paths), pathOptions);
    paths.delete('sand');
    paths.delete('rock');
    paths.set('level1', base);
    paths.set('water', water ? ocean.unite(water, pathOptions) : ocean);
  } else {
    if (water) {
      terrainKeys.forEach((key) => {
        const ground = paths.get(key);
        if (ground) paths.set(key, ground.subtract(water, pathOptions));
      });
    }
    paths.delete('water');
    paths.set('sand', mergeTerrain(paths));
  }
}

export function restoreBlueprint(blueprint: Blueprint, version = getMapVersion()): Region {
  const bounds = new paper.Rectangle(0, 0, blueprint.width, blueprint.height);
  const slices = new Map<string, paper.PathItem>();
  blueprint.paths.forEach(({ key, data }) => {
    if (!Object.prototype.hasOwnProperty.call(layerDefinition, key) && !pathDefinition[key]?.priority) return;
    slices.set(key, new paper.CompoundPath({ pathData: data, insert: false }));
  });
  if (blueprint.mapVersion !== version) adaptTerrain(slices, bounds, version);
  const paths = [...slices]
    .filter(([, slice]) => !slice.isEmpty())
    .sort(([a], [b]) => getDrawingPriority(a, version) - getDrawingPriority(b, version))
    .map(([key, slice]) => {
      styleDrawingPath(slice, key, version);
      return { key, slice };
    });
  const objects = blueprint.objects.flatMap(({ category, type, x, y }) => {
    const data = { category, type };
    const definition = getObjectDefinition(data);
    return definition && Number.isFinite(x) && Number.isFinite(y)
      ? [{ data, definition, position: new paper.Point(x, y) }]
      : [];
  });
  const annotations = readAnnotations(blueprint.annotations, blueprint.width, blueprint.height);
  return { bounds, paths, objects, annotations };
}
