import paper from 'paper';

import { horizontalBlocks, horizontalDivisions, verticalBlocks, verticalDivisions } from './constants';

export type MapAnnotation = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  note: string;
};

export function createAnnotationId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}

export function annotationBounds(annotation: MapAnnotation) {
  return new paper.Rectangle(annotation.x, annotation.y, annotation.width, annotation.height);
}

export function withAnnotationBounds(annotation: Pick<MapAnnotation, 'id' | 'note'>, bounds: paper.Rectangle): MapAnnotation {
  const { x, y, width, height } = bounds;
  return { ...annotation, x, y, width, height };
}

export function translateAnnotation(annotation: MapAnnotation, offset: paper.Point): MapAnnotation {
  return { ...annotation, x: annotation.x + offset.x, y: annotation.y + offset.y };
}

export function readAnnotations(
  data: unknown,
  width = horizontalBlocks * horizontalDivisions,
  height = verticalBlocks * verticalDivisions,
): MapAnnotation[] {
  if (!Array.isArray(data)) return [];
  const ids = new Set<string>();
  return data.flatMap((entry) => {
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
      typeof entry.note !== 'string' || !entry.note.trim() ||
      ![entry.x, entry.y, entry.width, entry.height].every(Number.isInteger) ||
      entry.x < 0 || entry.y < 0 || entry.width <= 0 || entry.height <= 0 ||
      entry.x + entry.width > width || entry.y + entry.height > height) return [];
    const { id, x, y, width: areaWidth, height: areaHeight, note } = entry;
    ids.add(id);
    return [{ id, x, y, width: areaWidth, height: areaHeight, note }];
  });
}
