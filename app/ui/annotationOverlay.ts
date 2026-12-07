import paper from 'paper';

import { annotationBounds, type MapAnnotation } from '../annotations';
import { emitter } from '../emitter';
import { layers } from '../layers';
import { state } from '../state';
import { getInnerDrawableBounds } from './edgeTiles';

let overlay: paper.Group;
let labels: { annotation: MapAnnotation; bounds: paper.Rectangle; outline: paper.Path; badge: paper.Group }[] = [];
let lastScale: paper.Point | null = null;
let regionEditing = false;
let comparingAnnotations = false;
let openAnnotation: (annotation: MapAnnotation) => boolean;

function annotationOutlinesVisible() {
  return !regionEditing || comparingAnnotations;
}

function updateAnnotationOutlines() {
  const visible = annotationOutlinesVisible();
  labels.forEach(({ outline }) => { outline.visible = visible; });
}

export function setAnnotationComparison(enabled: boolean) {
  if (comparingAnnotations === enabled) return;
  comparingAnnotations = enabled;
  updateAnnotationOutlines();
}

function previewText(note: string) {
  const characters = Array.from(note.replace(/\s+/g, ' ').trim());
  return characters.length > 13 ? `${characters.slice(0, 13).join('')}…` : characters.join('');
}

export function resizeAnnotationBadges() {
  if (!labels.length) return;
  const scale = layers.mapOverlayLayer.scaling.multiply(paper.view.scaling);
  if (!scale.x || !scale.y || (lastScale && scale.equals(lastScale))) return;
  lastScale = scale;
  const inverse = new paper.Point(1 / Math.abs(scale.x), 1 / Math.abs(scale.y));
  const map = getInnerDrawableBounds();
  labels.forEach(({ bounds, badge }) => {
    badge.scaling = inverse;
    badge.position = new paper.Point(
      Math.max(map.left, Math.min(bounds.left + 3 * inverse.x, map.right - badge.bounds.width)),
      Math.max(map.top, Math.min(bounds.top + 3 * inverse.y, map.bottom - badge.bounds.height)),
    );
  });
}

function drawAnnotations() {
  lastScale = null;
  overlay.removeChildren();
  labels = state.annotations.map((annotation) => {
    const bounds = annotationBounds(annotation);
    const outline = new paper.Path.Rectangle({
      rectangle: bounds,
      strokeColor: '#f2be42',
      strokeWidth: 1.8,
      strokeScaling: false,
      fillColor: new paper.Color(0.95, 0.75, 0.26, 0.10),
      insert: false,
      locked: true,
      visible: annotationOutlinesVisible(),
    });
    const text = new paper.PointText({
      point: [9, 15.5],
      fillColor: '#433223',
      fontFamily: '"Hiragino Maru Gothic ProN", "Yuanti SC", "PingFang SC", system-ui, sans-serif',
      fontSize: 12,
      fontWeight: '700',
      content: previewText(annotation.note),
      insert: false,
    });
    const background = new paper.Path.Rectangle({
      rectangle: new paper.Rectangle(0, 0, text.bounds.right + 9, 23),
      radius: new paper.Size(11, 11),
      fillColor: '#fffdf5',
      strokeColor: '#f2be42',
      strokeWidth: 1.8,
      insert: false,
    });
    const badge = new paper.Group({ children: [background, text], applyMatrix: false, insert: false, locked: regionEditing });
    badge.pivot = new paper.Point(0, 0);
    badge.onMouseDown = (event: paper.MouseEvent) => {
      if (openAnnotation(annotation)) event.stop();
    };
    overlay.addChildren([outline, badge]);
    return { annotation, bounds, outline, badge };
  });
  resizeAnnotationBadges();
}

export function annotationAt(point: paper.Point) {
  for (let index = labels.length - 1; index >= 0; index -= 1) {
    if (labels[index].badge.bounds.contains(point)) return labels[index].annotation;
  }
  for (let index = labels.length - 1; index >= 0; index -= 1) {
    if (labels[index].bounds.contains(point)) return labels[index].annotation;
  }
  return undefined;
}

export function initAnnotationOverlay(selectBadge: (annotation: MapAnnotation) => boolean) {
  openAnnotation = selectBadge;
  overlay = new paper.Group({ name: 'area-annotations', insert: false });
  layers.mapOverlayLayer.addChild(overlay);
  emitter.on('annotationsChanged', drawAnnotations);
  emitter.on('resize', resizeAnnotationBadges);
  emitter.on('toolSwitched', (tool) => {
    // Region editing resolves badge hits together with its selection handles.
    regionEditing = tool.type === 'region';
    updateAnnotationOutlines();
    labels.forEach(({ badge }) => { badge.locked = regionEditing; });
  });
}
