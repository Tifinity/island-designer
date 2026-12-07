import i18next from 'i18next';

import { imgPath, originalEditorUrl } from '../constants';
import { emitter } from '../emitter';
import { switchMapSlot } from '../load';
import { getActiveMapSlot, mapSlots, readMapSlot } from '../mapSlots';
import { isEditorUiVisible } from './leftMenu';
import { showToast } from './toast';
import './mapSlotBar.scss';

function createAcnhIcon(file: string, className = 'acnh-btn-icon') {
  const img = document.createElement('img');
  img.src = `${imgPath}acnh/${file}`;
  img.alt = '';
  img.className = className;
  img.setAttribute('aria-hidden', 'true');
  img.decoding = 'async';
  return img;
}

export function initMapSlotBar(dock: HTMLElement) {
  const bar = document.createElement('nav');
  bar.className = 'map-slot-bar';
  const labelWrap = document.createElement('span');
  labelWrap.className = 'map-slot-bar__label';
  labelWrap.setAttribute('aria-hidden', 'true');
  const labelIcon = createAcnhIcon('town-island.png', 'map-slot-bar__icon');
  const labelText = document.createElement('span');
  labelWrap.append(labelIcon, labelText);
  bar.append(labelWrap);
  let switching = false;
  let mapReady = false;

  const buttons = mapSlots.map((slot) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', async () => {
      if (switching || slot === getActiveMapSlot()) return;
      switching = true;
      render();
      try {
        if (!await switchMapSlot(slot)) showToast(i18next.t('map_slot_error'));
      } catch {
        showToast(i18next.t('map_slot_error'));
      } finally {
        switching = false;
        render();
      }
    });
    bar.append(button);
    return button;
  });

  const original = document.createElement('a');
  original.className = 'original-tool-link';
  original.href = originalEditorUrl;
  original.target = '_blank';
  original.rel = 'noopener noreferrer';
  const originalIcon = createAcnhIcon('leaf.png', 'original-tool-link__icon');
  const originalText = document.createElement('span');
  original.append(originalIcon, originalText);
  document.getElementById('app')?.append(original);

  function render() {
    const mapSlotsLabel = i18next.t('map_slots');
    labelText.textContent = mapSlotsLabel;
    originalText.textContent = i18next.t('original_editor');
    bar.setAttribute('aria-label', mapSlotsLabel);
    bar.hidden = !mapReady || !isEditorUiVisible();
    original.hidden = bar.hidden;
    mapSlots.forEach((slot) => {
      const button = buttons[slot];
      const number = slot + 1;
      const active = slot === getActiveMapSlot();
      const exists = active || !!readMapSlot(slot);
      button.textContent = exists ? String(number) : `${number} +`;
      button.dataset.empty = String(!exists);
      button.title = i18next.t(exists ? 'map_slot_number' : 'map_slot_new', { number });
      button.setAttribute('aria-label', button.title);
      button.setAttribute('aria-pressed', String(active));
      button.disabled = switching;
    });
  }

  dock.append(bar);
  emitter.on('mapLoaded', () => { mapReady = true; render(); });
  emitter.on('mapSlotsChanged', render);
  emitter.on('editorUiChanged', render);
  new MutationObserver(render).observe(document.body, { attributeFilter: ['class'] });
  i18next.on('languageChanged', render);
  i18next.store.on('added', render);
  render();
}
