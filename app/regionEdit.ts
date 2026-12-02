import paper from 'paper';

import { annotationBounds, createAnnotationId, MapAnnotation, translateAnnotation } from './annotations';
import { colors } from './colors';
import { layers } from './layers';
import { isV2Map } from './mapState';
import { addToHistory, applyCommand, objectCreateCommand, objectPositionCommand, state } from './state';
import { getInnerDrawableBounds } from './ui/edgeTiles';

export type RegionMode = 'move' | 'copy';
export type RegionPaths = Record<string, { before?: paper.PathItem; after: paper.PathItem }>;
export type RegionObject = {
  data: { category: string; type: string; id?: number };
  position: paper.Point;
  definition: { size: paper.Size };
};
export type Region = {
  bounds: paper.Rectangle;
  paths: { key: string; slice: paper.PathItem }[];
  objects: RegionObject[];
  annotations: MapAnnotation[];
};

export function captureRegion(bounds: paper.Rectangle) {
  const clip = new paper.Path.Rectangle({ rectangle: bounds, insert: false });
  // Keep the map's stacking order in the preview, including water and paths.
  const order = new Map(layers.mapLayer.children.map((child, index) => [child.id, index]));
  const paths = Object.entries(state.drawing)
    .sort((a, b) => (order.get(a[1].id) ?? 0) - (order.get(b[1].id) ?? 0))
    .flatMap(([key, path]) => {
      if (path.isEmpty() || !path.bounds.intersects(bounds)) return [];
      const slice = path.intersect(clip, { insert: false });
      if (slice.isEmpty() || Math.abs((slice as paper.Path | paper.CompoundPath).area) < 1e-8) return [];
      slice.style = path.style;
      slice.opacity = path.opacity;
      return [{ key, slice }];
    });

  const objects = Object.values(state.objects).filter((object) => {
    const footprint = new paper.Rectangle(object.position, object.definition.size);
    // Use the placement footprint rather than the part of the sprite that protrudes from it.
    const { x, y } = footprint.center;
    return x >= bounds.left && x < bounds.right && y >= bounds.top && y < bounds.bottom;
  });

  const annotations = state.annotations.filter((annotation) => bounds.contains(annotationBounds(annotation)));
  return { bounds, paths, objects, annotations };
}

export function canPlaceRegion(region: Region, offset: paper.Point) {
  const mapBounds = getInnerDrawableBounds();
  const destination = new paper.Rectangle(region.bounds.topLeft.add(offset), region.bounds.size);
  return mapBounds.contains(destination) && region.objects.every((object) =>
    mapBounds.contains(new paper.Rectangle(object.position.add(offset), object.definition.size)),
  );
}

export function placeRegion(region: Region, offset: paper.Point, mode: RegionMode | 'paste') {
  if ((mode !== 'paste' && offset.isZero()) || !canPlaceRegion(region, offset)) return false;

  const source = new paper.Path.Rectangle({ rectangle: region.bounds, insert: false });
  const destination = new paper.Path.Rectangle({
    rectangle: new paper.Rectangle(region.bounds.topLeft.add(offset), region.bounds.size),
    insert: false,
  });
  const clear = mode === 'move' ? source.unite(destination, { insert: false }) : destination;
  const slices = new Map(region.paths.map(({ key, slice }) => [key, slice]));
  const paths: RegionPaths = {};

  const keys = new Set([...Object.keys(state.drawing), ...slices.keys()]);
  keys.forEach((key) => {
    const current = state.drawing[key];
    const slice = slices.get(key);
    if (!slice && (!current || current.isEmpty() || !current.bounds.intersects(destination.bounds))) return;

    // V2 keeps its underlying grass when a region is moved away.
    const keepBaseGrass = isV2Map() && key === colors.level1.key;
    const cut = keepBaseGrass ? destination : clear;
    // Cut both locations before pasting the original slice so overlapping moves are safe.
    let after = current?.subtract(cut, { insert: false });
    if (slice) {
      const translated = slice.clone({ insert: false }) as paper.PathItem;
      translated.translate(offset);
      after = after ? after.unite(translated, { insert: false }) : translated;
    }
    if (after) paths[key] = { before: current?.clone({ insert: false }) as paper.PathItem | undefined, after };
  });

  const objects = region.objects.map((object) => {
    const position = object.position.add(offset);
    const { category, type } = object.data;
    return mode === 'move'
      ? objectPositionCommand(object.data.id, object.position, position)
      : objectCreateCommand({ category, type }, position);
  });

  let annotations;
  if (region.annotations.length) {
    const translated = region.annotations.map((annotation) => translateAnnotation(annotation, offset));
    const moved = new Map(translated.map((annotation) => [annotation.id, annotation]));
    const after = mode === 'move'
      ? state.annotations.map((annotation) => moved.get(annotation.id) ?? annotation)
      : [...state.annotations, ...translated.map((annotation) => ({ ...annotation, id: createAnnotationId() }))];
    annotations = { before: state.annotations, after };
  }

  if (!Object.keys(paths).length && !objects.length && !annotations) return false;
  const command = { type: 'region', paths, objects, annotations };
  applyCommand(command, true);
  addToHistory(command);
  return true;
}
