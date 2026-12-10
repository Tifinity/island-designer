import i18next from 'i18next';

import { Blueprint, deleteBlueprint, readBlueprints, saveBlueprint } from '../blueprints';
import { imgPath } from '../constants';
import type { Region } from '../regionEdit';
import { openBlueprintEditor } from './blueprintEditor';
import { showToast } from './toast';

function titleIcon(file: string) {
  const img = document.createElement('img');
  img.src = `${imgPath}acnh/${file}`;
  img.alt = '';
  img.className = 'blueprint-panel__title-icon';
  img.setAttribute('aria-hidden', 'true');
  return img;
}

export function createBlueprintPanel(getRegion: () => Region | null, load: (blueprint: Blueprint) => void) {
  const element = document.createElement('div');
  element.className = 'blueprint-panel';
  let view: 'save' | 'library' | null = null;
  let closeEditor: (() => void) | undefined;

  function close() {
    closeEditor?.();
    closeEditor = undefined;
    view = null;
    element.hidden = true;
    element.replaceChildren();
  }

  function button(label: string, onClick?: () => void, className?: string) {
    const item = document.createElement('button');
    item.type = 'button';
    if (className) item.className = className;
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
    renderLibrary();
  }

  function renderLibrary(focusedId?: string) {
    element.hidden = false;
    element.replaceChildren();
    const heading = document.createElement('div');
    heading.className = 'blueprint-panel__header';
    const title = document.createElement('strong');
    title.append(titleIcon('nook-diy-plus.png'), document.createTextNode(i18next.t('blueprint_library')));
    heading.append(title, button('blueprint_close', close));
    element.append(heading);

    const entries = readBlueprints();
    if (!entries.length) {
      const empty = document.createElement('p');
      empty.className = 'blueprint-panel__empty';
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
      }, 'acnh-panel-btn--primary');
      const labelOptions = { name: blueprint.name, interpolation: { escapeValue: false } };
      choose.setAttribute('aria-label', i18next.t('blueprint_load_named', labelOptions));
      const edit = button('blueprint_edit', () => {
        closeEditor = openBlueprintEditor(blueprint, () => {
          if (view === 'library') renderLibrary(blueprint.id);
        });
      });
      edit.setAttribute('aria-label', i18next.t('blueprint_edit_named', labelOptions));
      const remove = button('blueprint_delete', () => {
        if (!window.confirm(i18next.t('blueprint_confirm_delete', labelOptions))) return;
        if (!deleteBlueprint(blueprint.id)) {
          showToast(i18next.t('blueprint_storage_error'));
          return;
        }
        renderLibrary();
      }, 'acnh-panel-btn--danger');
      const actions = document.createElement('div');
      actions.className = 'blueprint-panel__row-actions';
      actions.append(choose, edit, remove);
      row.append(name, actions);
      element.append(row);
      if (focusedId === blueprint.id) edit.focus();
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
    const heading = document.createElement('div');
    heading.className = 'blueprint-panel__header';
    const title = document.createElement('strong');
    title.append(titleIcon('diy-recipe.png'), document.createTextNode(i18next.t('blueprint_save_region')));
    heading.append(title, button('blueprint_close', close));
    element.append(heading);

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
    const submit = button('blueprint_save', undefined, 'acnh-panel-btn--primary');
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
