import i18next from 'i18next';
import paper from 'paper';

import { createAnnotationId, withAnnotationBounds, type MapAnnotation } from '../annotations';
import { imgPath } from '../constants';
import { editAnnotations, state } from '../state';

type AnnotationSelection = { bounds: paper.Rectangle; annotation?: MapAnnotation };

function titleIcon(file: string) {
  const img = document.createElement('img');
  img.src = `${imgPath}acnh/${file}`;
  img.alt = '';
  img.className = 'annotation-panel__title-icon';
  img.setAttribute('aria-hidden', 'true');
  return img;
}

export function createAnnotationPanel(
  getSelection: () => AnnotationSelection | null,
  select: (annotation: MapAnnotation) => void,
  clearAnnotation: () => void,
) {
  const element = document.createElement('div');
  element.className = 'annotation-panel';
  element.hidden = true;

  function close() {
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

  function formFor({ bounds, annotation }: AnnotationSelection) {
    const form = document.createElement('form');
    const label = document.createElement('label');
    label.textContent = i18next.t('annotation_note');
    const input = document.createElement('textarea');
    input.rows = 3;
    input.required = true;
    input.value = annotation?.note ?? '';
    label.append(input);
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Escape') close();
    });
    const actions = document.createElement('div');
    actions.className = 'annotation-panel__header';
    const save = button('annotation_save', undefined, 'acnh-panel-btn--primary');
    save.type = 'submit';
    actions.append(save);
    if (annotation) {
      actions.append(button('annotation_delete', () => {
        editAnnotations(state.annotations.filter(({ id }) => id !== annotation.id));
        clearAnnotation();
        close();
      }, 'acnh-panel-btn--danger'));
    }
    form.append(label, actions);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const note = input.value.trim();
      if (!note) return;
      const updated = withAnnotationBounds({ id: annotation?.id ?? createAnnotationId(), note }, bounds);
      if (annotation?.note !== note) {
        const after = annotation
          ? state.annotations.map((entry) => entry.id === annotation.id ? updated : entry)
          : [...state.annotations, updated];
        editAnnotations(after);
      }
      select(updated);
      close();
    });
    return { form, input };
  }

  function open() {
    if (!element.hidden) {
      close();
      return;
    }
    element.hidden = false;
    const heading = document.createElement('div');
    heading.className = 'annotation-panel__header';
    const title = document.createElement('strong');
    title.append(titleIcon('nook-chat-log.png'), document.createTextNode(i18next.t('annotation_title')));
    heading.append(title, button('blueprint_close', close));
    element.append(heading);

    const selection = getSelection();
    const editor = selection ? formFor(selection) : null;
    if (editor) element.append(editor.form);
    if (!editor && !state.annotations.length) {
      const hint = document.createElement('p');
      hint.className = 'annotation-panel__empty';
      hint.textContent = i18next.t('annotation_empty');
      element.append(hint);
    }

    [...state.annotations].reverse().forEach((annotation) => {
      const row = document.createElement('div');
      row.className = 'annotation-panel__row';
      const choose = document.createElement('button');
      choose.type = 'button';
      choose.className = 'annotation-panel__pick';
      choose.textContent = annotation.note;
      choose.setAttribute('aria-pressed', String(selection?.annotation?.id === annotation.id));
      choose.addEventListener('click', () => {
        select(annotation);
        close();
      });
      const size = document.createElement('small');
      size.textContent = `${annotation.width} × ${annotation.height}`;
      choose.append(size);
      row.append(choose);
      element.append(row);
    });
    editor?.input.focus();
  }

  return { element, open, close };
}
