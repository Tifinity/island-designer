import i18next from 'i18next';
import paper from 'paper';

import { mirrorBlueprint, restoreBlueprint, updateBlueprint, type Blueprint } from '../blueprints';
import { colors } from '../colors';
import { imgPath } from '../constants';
import { createObjectPreviewAsync } from './createObject';
import { showToast } from './toast';
import './blueprintEditor.scss';

function svgElement<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
  return element;
}

function renderPreview(preview: SVGSVGElement, blueprint: Blueprint) {
  const { width, height, mapVersion } = blueprint;
  const { paths, objects, annotations } = restoreBlueprint(blueprint, mapVersion);
  preview.setAttribute('viewBox', `0 0 ${width} ${height}`);
  preview.replaceChildren(svgElement('rect', { width, height, fill: colors.water.cssColor }));
  paths.forEach(({ slice }) => preview.append(slice.exportSVG({ precision: 8 }) as SVGElement));
  if (objects.length) {
    const holder = svgElement('g');
    const objectLayer = new paper.Group({ insert: false });
    preview.append(holder);
    let renderQueued = false;
    objects.forEach(({ data, position }) => {
      const slot = objectLayer.addChild(new paper.Group({ insert: false }));
      createObjectPreviewAsync(data, (item: paper.Item) => {
        if (!holder.isConnected) return;
        item.position = position;
        slot.addChild(item);
        if (renderQueued) return;
        renderQueued = true;
        queueMicrotask(() => {
          renderQueued = false;
          // Export together so Paper assigns unique SVG clip IDs to each object.
          if (holder.isConnected) {
            holder.replaceChildren(objectLayer.exportSVG({ embedImages: false, precision: 8 }) as SVGElement);
          }
        });
      }, false);
    });
  }
  annotations.forEach(({ x, y, width, height, note }) => {
    const outline = svgElement('rect', { x, y, width, height, class: 'blueprint-editor__annotation' });
    const title = svgElement('title');
    title.textContent = note;
    outline.append(title);
    preview.append(outline);
  });
}

function action(label: string, onClick?: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = i18next.t(label);
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

export function openBlueprintEditor(original: Blueprint, onSave: () => void) {
  let horizontal = false;
  let vertical = false;
  let draft = original;

  const dialog = document.createElement('dialog');
  dialog.className = 'blueprint-editor';
  dialog.setAttribute('aria-labelledby', 'blueprint-editor-title');
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  dialog.addEventListener('keyup', (event) => event.stopPropagation());
  function close() {
    if (dialog.open) dialog.close();
    dialog.remove();
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  const form = document.createElement('form');
  const header = document.createElement('header');
  const icon = document.createElement('img');
  icon.src = `${imgPath}acnh/diy-recipe.png`;
  icon.alt = '';
  const heading = document.createElement('h2');
  heading.id = 'blueprint-editor-title';
  heading.textContent = i18next.t('blueprint_edit_title');
  const dimensions = document.createElement('span');
  dimensions.textContent = `${original.width} × ${original.height}`;
  header.append(icon, heading, dimensions);

  const label = document.createElement('label');
  label.textContent = i18next.t('blueprint_name');
  const input = document.createElement('input');
  input.value = original.name;
  input.required = true;
  label.append(input);

  const preview = svgElement('svg', {
    role: 'img',
    'aria-label': String(i18next.t('blueprint_preview')),
    class: 'blueprint-editor__preview',
  });
  const tools = document.createElement('div');
  tools.className = 'blueprint-editor__tools';
  const flipHorizontal = action('blueprint_flip_horizontal', () => {
    horizontal = !horizontal;
    refresh();
  });
  const flipVertical = action('blueprint_flip_vertical', () => {
    vertical = !vertical;
    refresh();
  });
  tools.append(flipHorizontal, flipVertical);

  const message = document.createElement('p');
  message.className = 'blueprint-editor__message';
  message.setAttribute('role', 'alert');
  const footer = document.createElement('footer');
  const cancel = action('blueprint_cancel', close);
  const save = action('blueprint_save');
  save.type = 'submit';
  footer.append(cancel, save);
  form.append(header, label, preview, tools, message, footer);
  dialog.append(form);

  function refresh() {
    flipHorizontal.setAttribute('aria-pressed', String(horizontal));
    flipVertical.setAttribute('aria-pressed', String(vertical));
    try {
      draft = mirrorBlueprint(original, horizontal, vertical);
      renderPreview(preview, draft);
      save.disabled = false;
      message.textContent = '';
    } catch {
      preview.replaceChildren();
      save.disabled = true;
      message.textContent = i18next.t('blueprint_load_error');
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (save.disabled) return;
    const name = input.value.trim();
    if (!name) {
      input.value = '';
      input.reportValidity();
      return;
    }
    if (!updateBlueprint(original, { ...draft, name })) {
      message.textContent = i18next.t('blueprint_storage_error');
      return;
    }
    close();
    onSave();
    showToast(i18next.t('blueprint_saved', { name, interpolation: { escapeValue: false } }));
  });

  document.body.append(dialog);
  dialog.showModal();
  refresh();
  return close;
}
