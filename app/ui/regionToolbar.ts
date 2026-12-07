import i18next from 'i18next';
import paper from 'paper';

import { annotationBounds, withAnnotationBounds, type MapAnnotation } from '../annotations';
import { colors } from '../colors';
import { imgPath } from '../constants';
import { Blueprint, restoreBlueprint } from '../blueprints';
import { emitter } from '../emitter';
import { layers } from '../layers';
import { captureRegion, canPlaceRegion, placeRegion, Region, RegionMode } from '../regionEdit';
import { editAnnotations, state } from '../state';
import { toolState } from '../tools/state';
import { getInnerDrawableBounds } from './edgeTiles';
import { isEditorUiVisible } from './leftMenu';
import { createObjectPreviewAsync } from './createObject';
import { createBlueprintPanel } from './blueprintPanel';
import { createAnnotationPanel } from './annotationPanel';
import { annotationAt, setAnnotationComparison } from './annotationOverlay';
import { initRegionHandles, resizeCursor, resizeEdgesAt, resizeRegionBounds, updateRegionHandles, type ResizeEdges } from './regionHandles';
import { showToast } from './toast';
import './regionToolbar.scss';

let toolbar: HTMLElement;
let toggle: HTMLButtonElement;
let move: HTMLButtonElement;
let copy: HTMLButtonElement;
let clear: HTMLButtonElement;
let saveBlueprint: HTMLButtonElement;
let library: HTMLButtonElement;
let annotationButton: HTMLButtonElement;
let blueprintPanel: ReturnType<typeof createBlueprintPanel>;
let annotationPanel: ReturnType<typeof createAnnotationPanel>;
let hint: HTMLElement;
let outline: paper.Path;
let preview: paper.Group;
let targetOutline: paper.Path;
let selection: paper.Rectangle | null = null;
let selectedAnnotationId: string | undefined;
let mode: RegionMode = 'move';
let gesture: {
  start: paper.Point;
  region?: Region;
  resize?: ResizeEdges;
  clickedAnnotation?: MapAnnotation;
  previous: paper.Rectangle | null;
  previousAnnotationId?: string;
} | null = null;
let blueprintPlacement: { region: Region; name: string } | null = null;
let placingBlueprint = false;
let previousTool = 'terrain';
let active = false;
let mapReady = false;

function setHint(text: string) {
  if (hint.textContent !== text) hint.textContent = text;
}

function showSelectionHint() {
  if (blueprintPlacement) {
    setHint(i18next.t('blueprint_place', { name: blueprintPlacement.name, interpolation: { escapeValue: false } }));
    return;
  }
  setHint(selection
    ? `${i18next.t(mode === 'move' ? 'region_drag_to_move' : 'region_drag_to_copy', {
      width: selection.width, height: selection.height,
    })}\n${i18next.t('region_resize_hint')}`
    : i18next.t(state.annotations.length ? 'annotation_select_or_draw' : 'region_draw_box'));
}

function setButtonLabel(button: HTMLButtonElement, text: string) {
  const label = button.querySelector('.region-toolbar__label');
  if (label) label.textContent = text;
  else button.textContent = text;
}

function updateControls() {
  toolbar.classList.toggle('region-toolbar--active', active);
  setButtonLabel(toggle, i18next.t('region_edit'));
  toggle.setAttribute('aria-pressed', String(active));
  setButtonLabel(move, i18next.t('region_move'));
  move.setAttribute('aria-pressed', String(mode === 'move'));
  setButtonLabel(copy, i18next.t('region_copy'));
  copy.setAttribute('aria-pressed', String(mode === 'copy'));
  setButtonLabel(clear, i18next.t(blueprintPlacement ? 'blueprint_cancel_placement' : 'region_clear'));
  setButtonLabel(saveBlueprint, i18next.t('blueprint_save_region'));
  setButtonLabel(library, i18next.t('blueprint_library'));
  setButtonLabel(annotationButton, i18next.t('annotation_title'));
  move.hidden = copy.hidden = clear.hidden = saveBlueprint.hidden = library.hidden = annotationButton.hidden = hint.hidden = !active;
  clear.disabled = !selection && !blueprintPlacement;
  saveBlueprint.disabled = !selection;
  showSelectionHint();
}

function syncRegionToolbar() {
  const hidden = !mapReady || !isEditorUiVisible();
  if (hidden && !toolbar.hidden) closeRegionPanels();
  if (toolbar.hidden !== hidden) toolbar.hidden = hidden;
}

function showSelection(bounds: paper.Rectangle | null, annotationId?: string) {
  selection = bounds;
  selectedAnnotationId = annotationId;
  outline.visible = bounds !== null;
  if (bounds) outline.bounds = bounds;
  setAnnotationComparison(bounds !== null && annotationId === undefined);
  refreshRegionHandles();
  clear.disabled = !bounds && !blueprintPlacement;
  saveBlueprint.disabled = !bounds;
  showSelectionHint();
}

export function refreshRegionHandles() {
  updateRegionHandles(selection);
}

function selectAnnotation(annotation: MapAnnotation) {
  showSelection(annotationBounds(annotation), annotation.id);
}

export function openAnnotationRegion(annotation: MapAnnotation) {
  if (toolbar.hidden || !isEditorUiVisible()) return false;
  if (!active) {
    toolState.switchToolType('region');
    toolState.focusOnCanvas(true);
  }
  closeRegionPanels();
  resetGesture();
  selectAnnotation(annotation);
  return true;
}

function showPlacedSelection(region: Region, offset: paper.Point) {
  const bounds = new paper.Rectangle(region.bounds.topLeft.add(offset), region.bounds.size);
  const annotation = [...state.annotations].reverse().find((entry) => annotationBounds(entry).equals(bounds));
  showSelection(bounds, annotation?.id);
}

function closeRegionPanels() {
  blueprintPanel.close();
  annotationPanel.close();
}

function resetGesture() {
  gesture = null;
  preview.removeChildren();
  preview.matrix.reset();
  preview.visible = false;
  targetOutline.visible = false;
  paper.view.element.style.cursor = '';
}

export function cancelRegionDrag() {
  if (blueprintPlacement) {
    placingBlueprint = false;
    preview.visible = targetOutline.visible = false;
    return;
  }
  if (!gesture) return;
  const { previous, previousAnnotationId } = gesture;
  resetGesture();
  showSelection(previous, previousAnnotationId);
}

export function clearRegionSelection() {
  if (!active || toolbar.hidden) return false;
  if (!selection && !blueprintPlacement && annotationPanel.element.hidden) return false;
  cancelBlueprintPlacement();
  closeRegionPanels();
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

function initDestinationPreview(region: Region) {
  preview.addChild(new paper.Path.Rectangle({ rectangle: region.bounds, fillColor: colors.water.color, insert: false }));
  region.paths.forEach(({ slice }) => preview.addChild(slice.clone({ insert: false })));
}

function showDestination(region: Region, offset: paper.Point, visible: boolean) {
  const valid = canPlaceRegion(region, offset);
  preview.matrix.set(1, 0, 0, 1, offset.x, offset.y);
  preview.visible = valid && visible;
  targetOutline.bounds = new paper.Rectangle(region.bounds.topLeft.add(offset), region.bounds.size);
  targetOutline.strokeColor = new paper.Color(valid ? '#fff6b8' : '#c93433');
  targetOutline.visible = visible;
  if (valid) showSelectionHint();
  else setHint(i18next.t('region_outside'));
}

function cancelBlueprintPlacement() {
  if (!blueprintPlacement) return;
  blueprintPlacement = null;
  placingBlueprint = false;
  resetGesture();
  updateControls();
}

function startBlueprintPlacement(blueprint: Blueprint) {
  annotationPanel.close();
  cancelBlueprintPlacement();
  resetGesture();
  try {
    const placement = { region: restoreBlueprint(blueprint), name: blueprint.name };
    blueprintPlacement = placement;
    showSelection(null);
    initDestinationPreview(placement.region);
    placement.region.objects.forEach(({ data, position }) => {
      createObjectPreviewAsync(data, (item: paper.Item) => {
        if (blueprintPlacement !== placement) {
          item.remove();
          return;
        }
        item.position = position;
        preview.addChild(item);
      });
    });
    updateControls();
  } catch {
    cancelBlueprintPlacement();
    showToast(i18next.t('blueprint_load_error'));
  }
}

function blueprintOffset(event: paper.MouseEvent) {
  const point = localPoint(event);
  return new paper.Point(Math.floor(point.x), Math.floor(point.y));
}

export function updateRegionPointer(event: paper.MouseEvent) {
  if (toolbar.hidden) return;
  if (blueprintPlacement) {
    showDestination(blueprintPlacement.region, blueprintOffset(event), true);
  } else if (!gesture) {
    const edges = selection && resizeEdgesAt(selection, localPoint(event));
    paper.view.element.style.cursor = edges ? resizeCursor(edges) : '';
  }
}

export function startRegionDrag(event: paper.MouseEvent) {
  if (toolbar.hidden) return;
  const start = localPoint(event);
  const limits = getInnerDrawableBounds();
  const resize = !blueprintPlacement && selection && resizeEdgesAt(selection, start);
  if (resize) {
    closeRegionPanels();
    gesture = { start, resize, clickedAnnotation: annotationAt(start), previous: selection, previousAnnotationId: selectedAnnotationId };
    paper.view.element.style.cursor = resizeCursor(resize);
    return;
  }
  if (start.x < limits.left || start.x >= limits.right || start.y < limits.top || start.y >= limits.bottom) return;
  if (blueprintPlacement) {
    placingBlueprint = true;
    updateRegionPointer(event);
    return;
  }
  closeRegionPanels();

  const clickedAnnotation = annotationAt(start);
  const fromSelection = selection?.contains(start) ||
    (clickedAnnotation && clickedAnnotation.id === selectedAnnotationId);
  const region = selection && fromSelection ? captureRegion(selection) : undefined;
  gesture = { start, region, clickedAnnotation, previous: selection, previousAnnotationId: selectedAnnotationId };
  if (!region) {
    if (!clickedAnnotation) showSelection(new paper.Rectangle(cell(start, limits), new paper.Size(1, 1)));
    return;
  }
  initDestinationPreview(region);
  region.objects.forEach((object) => preview.addChild(object.clone({ insert: false })));
}

export function updateRegionDrag(event: paper.MouseEvent) {
  if (blueprintPlacement) {
    updateRegionPointer(event);
    return;
  }
  if (!gesture) return;
  const point = localPoint(event);
  const { start, region, resize, previous, previousAnnotationId } = gesture;
  if (resize && previous) {
    showSelection(resizeRegionBounds(previous, resize, point.subtract(start), getInnerDrawableBounds()), previousAnnotationId);
  } else if (region) {
    const offset = point.subtract(start).round();
    showDestination(region, offset, !offset.isZero());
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
  if (blueprintPlacement) {
    if (!placingBlueprint || toolbar.hidden) return;
    placingBlueprint = false;
    const { region } = blueprintPlacement;
    const offset = blueprintOffset(event);
    if (!canPlaceRegion(region, offset)) {
      showDestination(region, offset, true);
      return;
    }
    placeRegion(region, offset, 'paste');
    cancelBlueprintPlacement();
    showPlacedSelection(region, offset);
    return;
  }
  if (!gesture) return;
  const delta = localPoint(event).subtract(gesture.start);
  const scale = layers.mapOverlayLayer.scaling.multiply(paper.view.scaling);
  if (gesture.clickedAnnotation && delta.multiply(scale).length <= 4) {
    const annotation = gesture.clickedAnnotation;
    resetGesture();
    selectAnnotation(annotation);
    return;
  }
  const { resize, previous, previousAnnotationId } = gesture;
  if (resize && previous) {
    const bounds = resizeRegionBounds(previous, resize, delta, getInnerDrawableBounds());
    resetGesture();
    if (previousAnnotationId && !bounds.equals(previous)) {
      editAnnotations(state.annotations.map((annotation) => annotation.id === previousAnnotationId
        ? withAnnotationBounds(annotation, bounds)
        : annotation));
    }
    showSelection(bounds, previousAnnotationId);
    return;
  }
  if (gesture.region) {
    const { region } = gesture;
    const offset = delta.round();
    resetGesture();
    if (!canPlaceRegion(region, offset)) {
      setHint(i18next.t('region_outside'));
    } else if (placeRegion(region, offset, mode)) {
      showPlacedSelection(region, offset);
    } else {
      showSelectionHint();
    }
  } else {
    updateRegionDrag(event);
    resetGesture();
  }
}

export function initRegionToolbar(dock: HTMLElement) {
  toolbar = document.createElement('section');
  toolbar.className = 'region-toolbar';
  toolbar.hidden = true;
  const actions = document.createElement('div');
  actions.className = 'region-toolbar__actions';
  actions.setAttribute('role', 'group');
  const button = (iconFile: string, onClick: () => void, extraClass?: string) => {
    const element = document.createElement('button');
    element.type = 'button';
    if (extraClass) element.className = extraClass;
    const icon = document.createElement('img');
    icon.src = `${imgPath}acnh/${iconFile}`;
    icon.alt = '';
    icon.className = 'region-toolbar__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.decoding = 'async';
    const textSpan = document.createElement('span');
    textSpan.className = 'region-toolbar__label';
    element.append(icon, textSpan);
    element.addEventListener('click', onClick);
    actions.appendChild(element);
    return element;
  };
  toggle = button('nook-room-sketch.png', () => toolState.switchToolType(active ? previousTool : 'region'), 'region-toolbar__toggle');
  move = button('construction-kit.png', () => { cancelBlueprintPlacement(); mode = 'move'; updateControls(); });
  copy = button('customization-kit.png', () => { cancelBlueprintPlacement(); mode = 'copy'; updateControls(); });
  clear = button('nook-rescue.png', clearRegionSelection, 'region-toolbar__danger');
  blueprintPanel = createBlueprintPanel(() => selection && captureRegion(selection), startBlueprintPlacement);
  annotationPanel = createAnnotationPanel(
    () => selection && { bounds: selection, annotation: state.annotations.find(({ id }) => id === selectedAnnotationId) },
    selectAnnotation,
    () => showSelection(selection),
  );
  saveBlueprint = button('diy-recipe.png', () => { annotationPanel.close(); blueprintPanel.openSave(); });
  library = button('nook-diy-plus.png', () => { annotationPanel.close(); blueprintPanel.openLibrary(); });
  annotationButton = button('nook-chat-log.png', () => {
    blueprintPanel.close();
    cancelBlueprintPlacement();
    annotationPanel.open();
  });
  hint = document.createElement('div');
  hint.className = 'region-toolbar__hint';
  hint.setAttribute('aria-live', 'polite');
  toolbar.append(actions, hint, blueprintPanel.element, annotationPanel.element);
  dock.append(toolbar);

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
  initRegionHandles();

  emitter.on('toolSwitched', (tool) => {
    active = tool.type === 'region';
    if (active) {
      toolState.deselectAll();
    } else {
      previousTool = tool.type;
      closeRegionPanels();
      cancelBlueprintPlacement();
      resetGesture();
      showSelection(null);
    }
    layers.mapIconLayer.locked = active;
    updateControls();
  });
  emitter.on('mapLoaded', () => {
    mapReady = true;
    closeRegionPanels();
    cancelBlueprintPlacement();
    resetGesture();
    showSelection(null);
    syncRegionToolbar();
  });
  emitter.on('mapVersionChanged', cancelBlueprintPlacement);
  emitter.on('editorUiChanged', syncRegionToolbar);
  emitter.on('resize', refreshRegionHandles);
  new MutationObserver(syncRegionToolbar).observe(document.body, { attributeFilter: ['class'] });
  emitter.on('historyUpdate', (action) => {
    if (action === 'undo' || action === 'redo') {
      closeRegionPanels();
      cancelBlueprintPlacement();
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
