import paper from 'paper';

import { createGrid } from './grid';
import { createMenu } from './ui/createMenu';
import { state, redo, undo, canUndo, canRedo } from './state';
import { emitter } from './emitter';
import {
  updateBrush,
  setBrushLineForce,
  initBrush,
  updatePaintColor,
} from './brush';
import { toolState } from './tools/state';
import { toolCategoryDefinition, initTools, loadObjectSprites } from './tools';
import { createButton } from './ui/createButton';
import { createLeftMenu, addHelpButton } from './ui/leftMenu';
import { showMainMenu } from './ui/mainMenu';
import { initLayers, layers } from './layers';
import { colors } from './colors';
import { tryLoadAutosaveMap } from './load';
import { initWaterfall } from './waterfall';
import { trackMainMenuAction } from './analytics';
import { backgroundInit, drawBackground } from './background';
import { resizeCoordinates } from './resizeCoordinates';
import { keys } from './keyboard';
import { initObjectPanel, isPanelClick } from './ui/objectPanel';
import { initRegionToolbar, openAnnotationRegion, refreshRegionHandles } from './ui/regionToolbar';
import { initMapSlotBar } from './ui/mapSlotBar';
import { initAnnotationOverlay, resizeAnnotationBadges } from './ui/annotationOverlay';

let undoMenuRef: paper.Group | null = null;
let mainMenuButtonRef: paper.Item | null = null;
let mainMenuButtonIconRef: paper.Item | null = null;

export function hideUndoMenu(): void {
  if (undoMenuRef) undoMenuRef.visible = false;
}

export function showUndoMenu(): void {
  if (undoMenuRef) undoMenuRef.visible = true;
}

export function hideMainMenuButton(): void {
  if (mainMenuButtonRef) mainMenuButtonRef.visible = false;
  if (mainMenuButtonIconRef) mainMenuButtonIconRef.visible = false;
}

export function showMainMenuButton(): void {
  if (mainMenuButtonRef) mainMenuButtonRef.visible = true;
  if (mainMenuButtonIconRef) mainMenuButtonIconRef.visible = true;
}

function initializeApp() {
  toolState.switchToolType(toolCategoryDefinition.terrain.type);
  updatePaintColor(colors.level1);
}

function onResize(event) {
  // Whenever the window is resized, recenter the path:
  resizeCoordinates();
  drawBackground();
  emitter.emit('resize', event);
}

let prevViewMatrix: paper.Matrix;
function onFrame() {
  if (!paper.view.matrix.equals(prevViewMatrix)) {
    const inverted = paper.view.matrix.inverted();
    layers.backgroundLayer.matrix = inverted;

    layers.fixedLayer.matrix = inverted;
    layers.modalLayer.matrix = inverted;
    resizeAnnotationBadges();
    refreshRegionHandles();
    prevViewMatrix = paper.view.matrix.clone();
  }
}

export function drawer() {
  initLayers();
  initWaterfall();

  layers.mapLayer.activate();

  // Todo: make state use a Listener paradigm rather than triggering method calls

  // ===============================================
  // GLOBAL FUNCTIONS

  prevViewMatrix = paper.view.matrix.clone();

  layers.fixedLayer.activate();

  layers.mapLayer.activate();

  // ===============================================
  // BACKGROUND

  backgroundInit();
  drawBackground();

  paper.view.onMouseDown = function onMouseDown(event) {
    if (keys.isSpaceDown) {
      return;
    }
    if (isPanelClick(event)) {
      return;
    }
    toolState.onDown(event);
    if (toolState.toolIsActive) {
      toolState.activeTool.definition.onMouseDown(event);
    }
  };
  paper.view.onMouseMove = function onMouseMove(event) {
    if (toolState.toolIsActive) {
      toolState.activeTool.definition.onMouseMove(event);
    }
  };
  paper.view.onMouseDrag = function onMouseDrag(event) {
    if (keys.isSpaceDown) {
      return;
    }
    if (toolState.toolIsActive) {
      toolState.activeTool.definition.onMouseDrag(event);
    }
  };
  paper.view.onMouseUp = function onMouseUp(event) {
    if (keys.isSpaceDown) {
      return;
    }
    if (toolState.toolIsActive) {
      toolState.activeTool.definition.onMouseUp(event);
    }
    toolState.onUp();
  };

  // ===============================================
  // MAIN UI
  window.addEventListener('beforeunload', (e) => {
    if (state.actionsSinceSave === 0) {
      return undefined;
    }

    const confirmationMessage =
      'It looks like you have been editing something. ' +
      'If you leave before saving, your changes will be lost.';
    (e || window.event).returnValue = confirmationMessage; // Gecko + IE
    return confirmationMessage; // Gecko + Webkit, Safari, Chrome etc.
  });

  // ===============================================
  // TOOLS
  createLeftMenu();

  layers.fixedLayer.activate();
  initTools();
  addHelpButton();
  initObjectPanel();

  function undoMenuButton(path, onPress) {
    const icon = new paper.Raster(path);
    icon.scaling = new paper.Point(0.45, 0.45);
    return createButton(icon, 20, onPress);
  }
  const redoButton = undoMenuButton('static/img/menu-redo.png', () => {
    redo();
  });
  const undoButton = undoMenuButton('static/img/menu-undo.png', () => {
    undo();
  });
  const undoMenu = createMenu(
    {
      undo: undoButton,
      redo: redoButton,
    },
    {
      spacing: 38,
      columnSpacing: 45,
      margin: 23,
      horizontal: true,
      noPointer: true,
    },
  );

  undoMenuRef = undoMenu;

  function updateUndoButtonState() {
    undoButton.data.disable(!canUndo());
    redoButton.data.disable(!canRedo());
  }
  emitter.on('historyUpdate', updateUndoButtonState);
  updateUndoButtonState();

  function positionUndoMenu() {
    undoMenu.position = new paper.Point(
      paper.view.bounds.width * paper.view.scaling.x,
      0,
    ).add(new paper.Point(-50, 30));
  }
  emitter.on('resize', () => {
    positionUndoMenu();
  });
  positionUndoMenu();

  // layout for mobile version
  // let mainMenuButton = new paper.Path.Circle(new paper.Point(paper.view.center.x, 0), 40);
  // mainMenuButtonIcon.position = new paper.Point(paper.view.center.x, 20);

  const mainMenuButton = new paper.Path.Circle(new paper.Point(30, 32), 23);
  mainMenuButton.fillColor = new paper.Color('#fff3c9');
  mainMenuButton.strokeColor = new paper.Color('#e4d8bc');
  mainMenuButton.strokeWidth = 2;
  mainMenuButton.shadowColor = new paper.Color(0.68, 0.50, 0.14, 0.22);
  mainMenuButton.shadowBlur = 0;
  mainMenuButton.shadowOffset = new paper.Point(0, 2);

  const mainMenuButtonIcon = new paper.Raster('static/img/acnh/phone-case.png');
  mainMenuButtonIcon.applyMatrix = false;
  mainMenuButtonIcon.position = new paper.Point(30, 32);
  mainMenuButtonIcon.scaling = new paper.Point(0.25, 0.25);
  mainMenuButtonIcon.locked = true;

  mainMenuButtonRef = mainMenuButton;
  mainMenuButtonIconRef = mainMenuButtonIcon;

  mainMenuButton.onMouseEnter = function () {
    if (paper.view?.element) {
      paper.view.element.style.cursor = 'pointer';
    }
    mainMenuButton.tweenTo({ fillColor: new paper.Color('#f7dc73'), strokeColor: new paper.Color('#d4961d') }, 140);
    mainMenuButtonIcon.tweenTo({ scaling: new paper.Point(0.28, 0.28), rotation: -6 }, { duration: 150, easing: 'easeOutCubic' });
  };
  mainMenuButton.onMouseLeave = function () {
    if (paper.view?.element && paper.view.element.style.cursor === 'pointer') {
      paper.view.element.style.cursor = '';
    }
    mainMenuButton.tweenTo({ fillColor: new paper.Color('#fff3c9'), strokeColor: new paper.Color('#e4d8bc') }, 140);
    mainMenuButtonIcon.tweenTo({ scaling: new paper.Point(0.25, 0.25), rotation: 0 }, { duration: 150, easing: 'easeOutCubic' });
  };
  mainMenuButton.onMouseDown = function () {
    mainMenuButtonIcon.scaling = new paper.Point(0.22, 0.22);
    mainMenuButton.fillColor = new paper.Color('#f2be42');
  };
  mainMenuButton.onMouseUp = function (event) {
    trackMainMenuAction('menu_open');
    showMainMenu(true);
    if (mainMenuButton && mainMenuButton.onMouseLeave) {
      mainMenuButton.onMouseLeave(event);
    }
  };

  layers.fixedLayer.activate();

  resizeCoordinates();

  layers.mapOverlayLayer.activate();
  createGrid();

  // ===============================================
  // COORDINATE LABEL

  layers.mapOverlayLayer.activate();

  initBrush();
  updateBrush();
  setBrushLineForce(false);

  layers.mapLayer.activate();

  const rightDock = document.createElement('div');
  rightDock.className = 'editor-right-dock';
  document.getElementById('app')?.append(rightDock);
  initMapSlotBar(rightDock);
  initAnnotationOverlay((annotation) => !keys.isSpaceDown && openAnnotationRegion(annotation));
  initRegionToolbar(rightDock);

  // Load remaining sprites after first map load (map object sprites
  // are already in-flight via createObjectAsync's per-item loading)
  let spritesLoaded = false;
  emitter.on('mapLoaded', () => {
    if (spritesLoaded) return;
    spritesLoaded = true;
    loadObjectSprites();
  });

  const hasAutosave = tryLoadAutosaveMap();

  if (!hasAutosave) {
    // No map to load — load all sprites immediately
    loadObjectSprites();
  }

  paper.view.onResize = onResize;
  paper.view.onFrame = onFrame;
  initializeApp();
  resizeCoordinates();
}
