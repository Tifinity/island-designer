// @ts-nocheck
import paper from 'paper';
import * as animatePaper from 'paper-animate';
import i18next from 'i18next';

import { renderModal } from './modal';
import { colors } from '../colors';
import { saveMapToFile, showPendingSaveTutorial } from '../save';
import { loadMapFromFile } from '../load';
import { showSwitchModal } from './tracingOverlayModal';
import { OpenMapSelectModal, OpenConvertModal } from '../components/ModalMapSelect';
import { OpenSettingsModal } from '../components/ModalSettings';
import { trackMainMenuAction } from '../analytics';
import { isV2Map } from '../mapState';
import { emitter } from '../emitter';


export let mainMenu: paper.Group;

function createMenuButton(
  name: string,
  img: string,
  bgColor: string,
  column: number,
  row: number,
  onMouseDown: () => void,
) {
  const buttonGroup = new paper.Group();

  const hitSizeHalf = new paper.Point(36, 36);
  const hitSize = new paper.Size(72, 72);

  // ACNH NookPhone App Squircle Tile + original game icon
  const tileGroup = new paper.Group();
  tileGroup.applyMatrix = false;
  tileGroup.locked = true;

  const tileShadow = new paper.Path.Rectangle(
    new paper.Rectangle(-27, -24, 54, 54),
    new paper.Size(18, 18),
  );
  tileShadow.fillColor = new paper.Color(0.35, 0.27, 0.18, 0.18);

  const tileBg = new paper.Path.Rectangle(
    new paper.Rectangle(-27, -27, 54, 54),
    new paper.Size(18, 18),
  );
  tileBg.fillColor = new paper.Color(bgColor);
  tileBg.strokeColor = new paper.Color(1, 1, 1, 0.65);
  tileBg.strokeWidth = 1.5;

  const icon = new paper.Raster(img);
  icon.scaling = new paper.Point(0.22, 0.22);
  icon.position = new paper.Point(0, 0);

  tileGroup.addChildren([tileShadow, tileBg, icon]);

  const hitTarget = new paper.Path.Rectangle(
    new paper.Point(0, 0).subtract(hitSizeHalf),
    hitSize,
  );
  hitTarget.fillColor = colors.invisible.color;

  buttonGroup.applyMatrix = false;
  buttonGroup.addChildren([hitTarget, tileGroup]);
  buttonGroup.position = new paper.Point(20 + column * 72, row * 72);

  buttonGroup.onMouseDown = function () {
    onMouseDown();
  };

  buttonGroup.onMouseEnter = function () {
    if (paper.view?.element) {
      paper.view.element.style.cursor = 'pointer';
    }
    mainMenu.data.text.content = name;

    tileGroup.position = new paper.Point(0, 0);
    animatePaper.animate(tileGroup, [
      {
        properties: {
          position: { y: '-6' },
          scale: 1.1,
        },
        settings: {
          duration: 70,
          easing: 'easeOutQuad',
        },
      },
      {
        properties: {
          position: { y: '+8' },
        },
        settings: {
          duration: 70,
          easing: 'easeInQuad',
        },
      },
      {
        properties: {
          position: { y: '-2' },
        },
        settings: {
          duration: 120,
          easing: 'easeOutQuad',
        },
      },
    ]);
  };
  buttonGroup.onMouseLeave = function () {
    if (paper.view?.element && paper.view.element.style.cursor === 'pointer') {
      paper.view.element.style.cursor = '';
    }
    animatePaper.animate(tileGroup, {
      properties: {
        scale: 1,
      },
      settings: {
        duration: 80,
        easing: 'easeOutQuad',
      },
    });
  };

  return buttonGroup;
}

export function showMainMenu(isShown: boolean) {
  if (!mainMenu) {
    if (!isShown) {
      return;
    }
    mainMenu = renderModal(i18next.t('mainmenu'), 268, 384, () => {
      showMainMenu(false);
    });

    const saveButton = createMenuButton(
      i18next.t('save_image'),
      'static/img/acnh/nook-camera.png',
      '#d5bdf2',
      0, 0,
      () => {
        trackMainMenuAction('save');
        saveMapToFile();
      },
    );
    const loadButton = createMenuButton(
      i18next.t('load_map'),
      'static/img/acnh/nook-map.png',
      '#a8e4cb',
      1, 0,
      () => {
        trackMainMenuAction('open');
        loadMapFromFile();
      },
    );
    const newButton = createMenuButton(
      i18next.t('new_map'),
      'static/img/acnh/nook-island-designer.png',
      '#f8c37c',
      2, 0,
      () => {
        trackMainMenuAction('new_map');
        // eslint-disable-next-line no-alert, no-restricted-globals
        OpenMapSelectModal();
        showMainMenu(false);
      },
    );
    const switchButton = createMenuButton(
      i18next.t('tracing_overlay'),
      'static/img/acnh/nook-room-sketch.png',
      '#a3d6f5',
      0, 1,
      () => { trackMainMenuAction('overlay'); showSwitchModal(true); },
    );

    const upgradeButton = createMenuButton(
      i18next.t('upgrade_to_v2'),
      'static/img/acnh/nook-hhn.png',
      '#f7a6a6',
      0, 1,
      () => {
        trackMainMenuAction('upgrade_v2');
        OpenConvertModal();
        showMainMenu(false);
      },
    );
    upgradeButton.visible = !isV2Map();

    const settingsButton = createMenuButton(
      i18next.t('settings'),
      'static/img/acnh/nook-passport.png',
      '#f7e07f',
      0, 1,
      () => {
        trackMainMenuAction('settings');
        OpenSettingsModal();
        showMainMenu(false);
      },
    );

    // Row 1 buttons in display order; settings always last.
    const row1Buttons = [switchButton, upgradeButton, settingsButton];
    function layoutRow1() {
      let col = 0;
      for (const btn of row1Buttons) {
        if (btn.visible) {
          btn.position = new paper.Point(20 + col * 72, 1 * 72);
          col++;
        }
      }
    }

    const updateUpgradeVisibility = () => {
      upgradeButton.visible = !isV2Map();
      layoutRow1();
    };
    emitter.on('mapVersionChanged', updateUpgradeVisibility);
    emitter.on('mapLoaded', updateUpgradeVisibility);
    layoutRow1();

    const twitterButton = createMenuButton(
      i18next.t('twitter'),
      'static/img/acnh/nook-friends.png',
      '#b5e396',
      0, 3,
      () => {
        window.open('https://twitter.com/island_designer', '_blank');
      },
    );
    twitterButton.position = new paper.Point(20, 198);

    mainMenu.data.contents.addChildren([
      saveButton,
      loadButton,
      newButton,
      switchButton,
      upgradeButton,
      settingsButton,
      twitterButton,
    ]);
    mainMenu.opacity = 0;
  }
  if (isShown) {
    mainMenu.data.text.content = i18next.t('mainmenu');
  }
  mainMenu.tweenTo({ opacity: isShown ? 1 : 0 }, 200);
  mainMenu.locked = !isShown;
  emitter.emit('editorUiChanged');
  if (!isShown) {
    showPendingSaveTutorial();
  }
}
