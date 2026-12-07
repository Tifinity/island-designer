import paper from 'paper';
import { showHelpMenu } from './help';
import { createButton } from './createButton';
import { imgPath } from '../constants';
import { layers } from '../layers';
import { emitter } from '../emitter';
import { toolCategoryDefinition } from '../tools';
import { modals } from './modal';

let leftToolMenuPosition: paper.Point;
let leftToolMenu: paper.Group;
let leftToolMenuBacking: paper.Path;
let leftToolMenuBorder: paper.Path;
const leftToolMenuIconHeight = 50;
const defaultBackingHeight = 486;
const extendedBackingHeight = 536;

export function addToLeftToolMenu(icon?: any) {
  if (!icon) {
    const divider = new paper.Path.Line(
      new paper.Point(-16, leftToolMenuPosition.y - 10),
      new paper.Point(16, leftToolMenuPosition.y - 10),
    );
    divider.strokeColor = new paper.Color('#e4d8bc');
    divider.strokeWidth = 2;
    divider.strokeCap = 'round';
    divider.dashArray = [4, 4];
    leftToolMenu.addChild(divider);
    leftToolMenuPosition.y += leftToolMenuIconHeight / 2;
    return;
  }

  icon.position = leftToolMenuPosition;
  leftToolMenu.addChild(icon);
  leftToolMenuPosition.y += leftToolMenuIconHeight;
}

export function createLeftMenu() {
  layers.fixedLayer.activate();

  leftToolMenu = new paper.Group();
  leftToolMenu.applyMatrix = false;
  leftToolMenu.position = new paper.Point(30, 0);

  // Outer warm cream border + subtle floating shadow (ACNH NookPhone dock feel)
  leftToolMenuBorder = new paper.Path();
  leftToolMenuBorder.strokeColor = new paper.Color('#e4d8bc');
  leftToolMenuBorder.strokeWidth = 126;
  leftToolMenuBorder.strokeCap = 'round';
  leftToolMenuBorder.segments = [
    new paper.Segment(new paper.Point(-30, -4)),
    new paper.Segment(new paper.Point(-30, defaultBackingHeight)),
  ];
  leftToolMenuBorder.shadowColor = new paper.Color(0.24, 0.36, 0.30, 0.22);
  leftToolMenuBorder.shadowBlur = 14;
  leftToolMenuBorder.shadowOffset = new paper.Point(3, 5);
  leftToolMenu.addChild(leftToolMenuBorder);

  leftToolMenuBacking = new paper.Path();
  leftToolMenuBacking.strokeColor = new paper.Color('#fffdf5');
  leftToolMenuBacking.strokeWidth = 120;
  leftToolMenuBacking.strokeCap = 'round';
  leftToolMenuBacking.segments = [
    new paper.Segment(new paper.Point(-30, -4)),
    new paper.Segment(new paper.Point(-30, defaultBackingHeight)),
  ];
  leftToolMenu.addChild(leftToolMenuBacking);

  // Soft dotted accent below main menu button
  const topDivider = new paper.Path.Line(
    new paper.Point(-16, 68),
    new paper.Point(16, 68),
  );
  topDivider.strokeColor = new paper.Color('#e4d8bc');
  topDivider.strokeWidth = 2;
  topDivider.strokeCap = 'round';
  topDivider.dashArray = [4, 4];
  leftToolMenu.addChild(topDivider);

  leftToolMenuPosition = new paper.Point(0, 40);

  // add gap
  leftToolMenuPosition.y += 60;
}

export function setLeftMenuExtended(extended: boolean): void {
  const height = extended ? extendedBackingHeight : defaultBackingHeight;
  if (leftToolMenuBacking) {
    leftToolMenuBacking.segments[1].point.y = height;
  }
  if (leftToolMenuBorder) {
    leftToolMenuBorder.segments[1].point.y = height;
  }
}

export function hideLeftMenu(): void {
  if (leftToolMenu) leftToolMenu.visible = false;
  // Hide any open tool sub-menus via their openMenu(false) which handles side effects
  // (e.g. terrain/path also hide brush size UI)
  Object.values(toolCategoryDefinition).forEach((cat: any) => {
    if (cat.openMenu && cat.iconMenu) cat.openMenu(false);
  });
  emitter.emit('editorUiChanged');
}

export function showLeftMenu(): void {
  if (leftToolMenu) leftToolMenu.visible = true;
  emitter.emit('editorUiChanged');
}

export function isEditorUiVisible(): boolean {
  return !!leftToolMenu?.visible && !document.body.classList.contains('ReactModal__Body--open') &&
    !modals.some((modal) => !modal.locked && modal.visible);
}

export function addHelpButton() {
  addToLeftToolMenu(); // add gap

  const btn = new paper.Raster(`${imgPath}acnh/nook-help-101.png`);
  btn.scaling = new paper.Point(0.18, 0.18);
  btn.position = new paper.Point(0, 0);

  const button = createButton(btn, 21, () => showHelpMenu(true), {
    highlightedColor: new paper.Color('#eaf7ef'),
    selectedColor: new paper.Color('#d7f2e5'),
  });
  addToLeftToolMenu(button);
}
