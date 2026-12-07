import paper from 'paper';

import { renderModal } from './modal';
import { colors } from '../colors';
import i18next from 'i18next';
import { trackMiscAction } from '../analytics';

export let helpMenu: paper.Group;

export function showHelpMenu(isShown: boolean) {
  if (isShown) trackMiscAction('help_menu');
  if (!helpMenu) {
    helpMenu = renderModal(i18next.t('hotkey'), 340, 560, () => {
      showHelpMenu(false);
    });
    helpMenu.onMouseUp = function () {
      showHelpMenu(false);
    };

    const helpText = new paper.PointText(new paper.Point(80, -10));
    helpText.justification = 'right';
    helpText.fontSize = 15;
    helpText.fontWeight = 'bold';
    helpText.fontFamily = '"Hiragino Maru Gothic ProN", "Yuanti SC", "PingFang SC", "TTNorms", sans-serif';
    helpText.fillColor = new paper.Color('#2c8a62');
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    helpText.content = i18next.t('hotkey_tips1', { modifier: isMac ? 'cmd' : 'ctrl' });

    const helpText2 = new paper.PointText(new paper.Point(100, -10));
    helpText2.justification = 'left';
    helpText2.fontSize = 15;
    helpText2.fontFamily = '"Hiragino Maru Gothic ProN", "Yuanti SC", "PingFang SC", "TTNorms", sans-serif';
    helpText2.fillColor = new paper.Color('#5a4634');
    helpText2.content = i18next.t('hotkey_tips2');

    const helpTextRaster = helpText.rasterize();
    const helpText2Raster = helpText2.rasterize();
    helpText.remove();
    helpText2.remove();

    const versionCode = new paper.PointText(
      new paper.Point(
        helpMenu.data.width / 2,
        helpMenu.data.height,
      )
    );
    versionCode.justification = 'center';
    versionCode.fontSize = 12;
    versionCode.fontFamily = 'TTNorms, sans-serif';
    versionCode.fillColor = colors.lightText.color;
    versionCode.content = 'v2.0.1';

    helpMenu.data.contents.addChildren([
      helpTextRaster,
      helpText2Raster,
      versionCode,
    ]);

    helpMenu.opacity = 0;
  }
  helpMenu.data.show(isShown);
}
