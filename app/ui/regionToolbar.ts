import i18next from 'i18next';
import paper from 'paper';

import { colors } from '../colors';
import { emitter } from '../emitter';
import { layers } from '../layers';
import { captureRegion, canPlaceRegion, placeRegion, Region, RegionMode } from '../regionEdit';
import { toolState } from '../tools/state';
import { getInnerDrawableBounds } from './edgeTiles';
import { isLeftMenuVisible } from './leftMenu';
import { modals } from './modal';
import './regionToolbar.scss';

let toolbar: HTMLElement;
let toggle: HTMLButtonElement;
let move: HTMLButtonElement;
let copy: HTMLButtonElement;
let clear: HTMLButtonElement;
let hint: HTMLElement;
let outline: paper.Path;
let preview: paper.Group;
let targetOutline: paper.Path;
let selection: paper.Rectangle | null = null;
let mode: RegionMode = 'move';
let gesture: { start: paper.Point; region?: Region; previous: paper.Rectangle | null } | null = null;
let previousTool = 'terrain';
let active = false;
let mapReady = false;

function setHint(text: string) {
  if (hint.textContent !== text) hint.textContent = text;
}

function showSelectionHint() {
  setHint(selection
    ? i18next.t(mode === 'move' ? 'region_drag_to_move' : 'region_drag_to_copy', {
      width: selection.width, height: selection.height,
    })
    : i18next.t('region_draw_box'));
}

function updateControls() {
  toggle.textContent = i18next.t('region_edit');
  toggle.setAttribute('aria-pressed', String(active));
  move.textContent = i18next.t('region_move');
  move.setAttribute('aria-pressed', String(mode === 'move'));
  copy.textContent = i18next.t('region_copy');
  copy.setAttribute('aria-pressed', String(mode === 'copy'));
  clear.textContent = i18next.t('region_clear');
  move.hidden = copy.hidden = clear.hidden = hint.hidden = !active;
  clear.disabled = !selection;
  showSelectionHint();
}

function syncRegionToolbar() {
  const hasModal = document.body.classList.contains('ReactModal__Body--open') ||
    modals.some((modal) => !modal.locked && modal.visible);
  const hidden = !mapReady || !isLeftMenuVisible() || hasModal;
  if (toolbar.hidden !== hidden) toolbar.hidden = hidden;
}

function showSelection(bounds: paper.Rectangle | null) {
  selection = bounds;
  outline.visible = bounds !== null;
  if (bounds) outline.bounds = bounds;
  clear.disabled = !bounds;
  showSelectionHint();
}

function resetGesture() {
  gesture = null;
  preview.removeChildren();
  preview.matrix.reset();
  preview.visible = false;
  targetOutline.visible = false;
}

export function cancelRegionDrag() {
  if (!gesture) return;
  const previous = gesture.previous;
  resetGesture();
  showSelection(previous);
}

export function clearRegionSelection() {
  if (!active || toolbar.hidden || !selection) return false;
  resetGesture();
  showSelection(null);
  return true;
}

function cell(point: paper.Point, limits: paper.Rectangle) {
  return new paper.Point(
    Math.min(limits.right - 1, Math.max(limits.left, Math.floor(point.x))),
    Math.min(limits.bottom - 1, Math.max(limits.top, Math.floor(point.y))),
  );
}

function localPoint(event: paper.MouseEvent) {
  return layers.mapOverlayLayer.globalToLocal(event.point);
}

export function startRegionDrag(event: paper.MouseEvent) {
  if (toolbar.hidden) return;
  const start = localPoint(event);
  const limits = getInnerDrawableBounds();
  if (start.x < limits.left || start.x >= limits.right || start.y < limits.top || start.y >= limits.bottom) return;

  const isInside = selection?.contains(start);
  const region = selection && isInside ? captureRegion(selection) : undefined;
  gesture = { start, region, previous: selection };
  if (!region) {
    showSelection(new paper.Rectangle(cell(start, limits), new paper.Size(1, 1)));
    return;
  }
  preview.addChild(new paper.Path.Rectangle({
    rectangle: region.bounds,
    fillColor: colors.water.color,
    insert: false,
  }));
  region.paths.forEach(({ slice }) => preview.addChild(slice.clone({ insert: false })));
  region.objects.forEach((object) => preview.addChild(object.clone({ insert: false })));
}

export function updateRegionDrag(event: paper.MouseEvent) {
  if (!gesture) return;
  const point = localPoint(event);
  const { start, region } = gesture;
  if (region) {
    const offset = point.subtract(start).round();
    const valid = canPlaceRegion(region, offset);
    preview.matrix.set(1, 0, 0, 1, offset.x, offset.y);
    preview.visible = valid && !offset.isZero();
    targetOutline.bounds = new paper.Rectangle(region.bounds.topLeft.add(offset), region.bounds.size);
    targetOutline.strokeColor = new paper.Color(valid ? '#fff6b8' : '#c93433');
    targetOutline.visible = !offset.isZero();
    if (valid) showSelectionHint();
    else setHint(i18next.t('region_outside'));
  } else {
    const limits = getInnerDrawableBounds();
    const a = cell(start, limits);
    const b = cell(point, limits);
    const topLeft = paper.Point.min(a, b);
    const bottomRight = paper.Point.max(a, b).add(new paper.Point(1, 1));
    showSelection(new paper.Rectangle(topLeft, bottomRight));
  }
}

export function finishRegionDrag(event: paper.MouseEvent) {
  if (!gesture) return;
  if (gesture.region) {
    const { region, start } = gesture;
    const offset = localPoint(event).subtract(start).round();
    resetGesture();
    if (!canPlaceRegion(region, offset)) {
      setHint(i18next.t('region_outside'));
    } else if (placeRegion(region, offset, mode)) {
      showSelection(new paper.Rectangle(region.bounds.topLeft.add(offset), region.bounds.size));
    } else {
      showSelectionHint();
    }
  } else {
    updateRegionDrag(event);
    resetGesture();
  }
}

export function initRegionToolbar() {
  toolbar = document.createElement('section');
  toolbar.className = 'region-toolbar';
  toolbar.hidden = true;
  const actions = document.createElement('div');
  actions.className = 'region-toolbar__actions';
  actions.setAttribute('role', 'group');
  const button = (onClick: () => void) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.addEventListener('click', onClick);
    actions.appendChild(element);
    return element;
  };
  toggle = button(() => toolState.switchToolType(active ? previousTool : 'region'));
  move = button(() => { mode = 'move'; updateControls(); });
  copy = button(() => { mode = 'copy'; updateControls(); });
  clear = button(clearRegionSelection);
  hint = document.createElement('div');
  hint.className = 'region-toolbar__hint';
  hint.setAttribute('aria-live', 'polite');
  toolbar.append(actions, hint);
  document.getElementById('app')?.appendChild(toolbar);

  const makeOutline = (fill: string, stroke: string) => {
    const item = new paper.Path.Rectangle({ rectangle: [0, 0, 1, 1], insert: false });
    item.locked = true;
    item.visible = false;
    item.fillColor = new paper.Color(fill);
    item.strokeColor = new paper.Color(stroke);
    item.strokeWidth = 1.8;
    item.strokeScaling = false;
    return item;
  };
  outline = makeOutline('rgba(255, 236, 145, .2)', '#fff2a1');
  outline.dashArray = [6, 4];
  preview = new paper.Group({ insert: false, applyMatrix: false, locked: true, visible: false, opacity: 0.8 });
  targetOutline = makeOutline('rgba(255, 246, 184, .12)', '#fff6b8');
  layers.mapOverlayLayer.addChildren([outline, preview, targetOutline]);

  emitter.on('toolSwitched', (tool) => {
    active = tool.type === 'region';
    if (active) {
      toolState.deselectAll();
    } else {
      previousTool = tool.type;
      resetGesture();
      showSelection(null);
    }
    layers.mapIconLayer.locked = active;
    updateControls();
  });
  emitter.on('mapLoaded', () => {
    mapReady = true;
    resetGesture();
    showSelection(null);
    syncRegionToolbar();
  });
  emitter.on('editorUiChanged', syncRegionToolbar);
  new MutationObserver(syncRegionToolbar).observe(document.body, { attributeFilter: ['class'] });
  emitter.on('historyUpdate', (action) => {
    if (action === 'undo' || action === 'redo') {
      resetGesture();
      showSelection(null);
    }
  });
  i18next.on('languageChanged', updateControls);
  i18next.store.on('added', updateControls);
  window.addEventListener('blur', cancelRegionDrag);
  paper.view.element.addEventListener('touchcancel', cancelRegionDrag);
  paper.view.element.addEventListener('touchstart', (event) => {
    if (event.touches.length > 1) cancelRegionDrag();
  }, { passive: true });
  updateControls();
}
