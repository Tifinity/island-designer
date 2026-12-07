import paper from 'paper';

import { layers } from '../layers';
import { clamp } from '../helpers/clamp';

export type ResizeEdges = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

const handlePixels = 7;
const hitPixels = 9;
let handles: paper.Group;

function pixelScale() {
  return layers.mapOverlayLayer.scaling.multiply(paper.view.scaling);
}

export function initRegionHandles() {
  handles = new paper.Group({ name: 'region-resize-handles', insert: false, locked: true, visible: false });
  for (let index = 0; index < 4; index += 1) {
    handles.addChild(new paper.Path.Circle({
      center: [0, 0],
      radius: 0.5,
      insert: false,
      fillColor: '#fffdf5',
      strokeColor: '#d4961d',
      strokeWidth: 2,
      strokeScaling: false,
    }));
  }
  layers.mapOverlayLayer.addChild(handles);
}

export function updateRegionHandles(bounds: paper.Rectangle | null) {
  if (!handles) return;
  handles.visible = bounds !== null;
  if (!bounds) return;
  const scale = pixelScale();
  if (!scale.x || !scale.y) return;
  const size = new paper.Size(handlePixels / scale.x, handlePixels / scale.y);
  const inset = new paper.Point(size.width / 2, size.height / 2);
  [bounds.topLeft, bounds.topRight, bounds.bottomRight, bounds.bottomLeft].forEach((corner, index) => {
    handles.children[index].bounds = new paper.Rectangle(corner.subtract(inset), size);
  });
}

function hitSide(position: number, length: number): -1 | 0 | 1 | null {
  if (position < -hitPixels || position > length + hitPixels) return null;
  const innerHit = Math.min(4, length / 4);
  if (position <= innerHit) return -1;
  if (position >= length - innerHit) return 1;
  return 0;
}

export function resizeEdgesAt(bounds: paper.Rectangle, point: paper.Point): ResizeEdges | null {
  const scale = pixelScale();
  const pixels = point.subtract(bounds.topLeft).multiply(scale);
  const x = hitSide(pixels.x, bounds.width * scale.x);
  const y = hitSide(pixels.y, bounds.height * scale.y);
  return x === null || y === null || (!x && !y) ? null : { x, y };
}

export function resizeRegionBounds(bounds: paper.Rectangle, edges: ResizeEdges, delta: paper.Point, limits: paper.Rectangle) {
  const { x, y } = delta.round();
  const left = edges.x === -1 ? clamp(bounds.left + x, limits.left, bounds.right - 1) : bounds.left;
  const right = edges.x === 1 ? clamp(bounds.right + x, bounds.left + 1, limits.right) : bounds.right;
  const top = edges.y === -1 ? clamp(bounds.top + y, limits.top, bounds.bottom - 1) : bounds.top;
  const bottom = edges.y === 1 ? clamp(bounds.bottom + y, bounds.top + 1, limits.bottom) : bounds.bottom;
  return new paper.Rectangle(left, top, right - left, bottom - top);
}

export function resizeCursor(edges: ResizeEdges) {
  if (!edges.x) return 'ns-resize';
  if (!edges.y) return 'ew-resize';
  return edges.x === edges.y ? 'nwse-resize' : 'nesw-resize';
}
