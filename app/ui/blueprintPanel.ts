import i18next from 'i18next';

import { Blueprint, deleteBlueprint, readBlueprints, saveBlueprint } from '../blueprints';
import type { Region } from '../regionEdit';
import { showToast } from './toast';

export function createBlueprintPanel(getRegion: () => Region | null, load: (blueprint: Blueprint) => void) {
  const element = document.createElement('div');
  element.className = 'blueprint-panel';
  let view: 'save' | 'library' | null = null;

  function close() {
    view = null;
    element.hidden = true;
    element.replaceChildren();
  }

  function button(label: string, onClick?: () => void) {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = i18next.t(label);
    if (onClick) item.addEventListener('click', onClick);
    return item;
  }

  function openLibrary() {
    if (view === 'library') {
      close();
      return;
    }
    view = 'library';
    element.hidden = false;
    element.replaceChildren();
    const heading = document.createElement('div');
    heading.className = 'blueprint-panel__header';
    const title = document.createElement('strong');
    title.textContent = i18next.t('blueprint_library');
    heading.append(title, button('blueprint_close', close));
    element.append(heading);

    const entries = readBlueprints();
    if (!entries.length) {
      const empty = document.createElement('p');
      empty.textContent = i18next.t('blueprint_empty');
      element.append(empty);
      return;
    }

    entries.forEach((blueprint) => {
      const row = document.createElement('div');
      row.className = 'blueprint-panel__row';
      const name = document.createElement('span');
      name.className = 'blueprint-panel__name';
      name.textContent = blueprint.name;
      const size = document.createElement('small');
      size.textContent = `${blueprint.width} × ${blueprint.height}`;
      name.append(size);
      const choose = button('blueprint_load', () => {
        close();
        load(blueprint);
      });
      const labelOptions = { name: blueprint.name, interpolation: { escapeValue: false } };
      choose.setAttribute('aria-label', i18next.t('blueprint_load_named', labelOptions));
      const remove = button('blueprint_delete', () => {
        if (!window.confirm(i18next.t('blueprint_confirm_delete', labelOptions))) return;
        if (!deleteBlueprint(blueprint.id)) {
          showToast(i18next.t('blueprint_storage_error'));
          return;
        }
        view = null;
        openLibrary();
      });
      row.append(name, choose, remove);
      element.append(row);
    });
  }

  function openSave() {
    if (view === 'save') {
      close();
      return;
    }
    view = 'save';
    element.hidden = false;
    element.replaceChildren();
    const form = document.createElement('form');
    const label = document.createElement('label');
    label.textContent = i18next.t('blueprint_name');
    const input = document.createElement('input');
    input.required = true;
    input.value = i18next.t('blueprint_default_name', { number: readBlueprints().length + 1 });
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Escape') close();
    });
    label.append(input);
    const submit = button('blueprint_save');
    submit.type = 'submit';
    const actions = document.createElement('div');
    actions.className = 'blueprint-panel__header';
    actions.append(submit, button('blueprint_close', close));
    form.append(label, actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = input.value.trim();
      const region = getRegion();
      if (!name || !region) return;
      if (saveBlueprint(name, region)) {
        close();
        showToast(i18next.t('blueprint_saved', { name, interpolation: { escapeValue: false } }));
      } else {
        showToast(i18next.t('blueprint_storage_error'));
      }
    });
    element.append(form);
    input.focus();
    input.select();
  }

  close();
  return { element, openLibrary, openSave, close };
}
