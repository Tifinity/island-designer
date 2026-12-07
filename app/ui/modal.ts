import { Color, Group, Path, Point, PointText, Raster, Rectangle, Size, view } from 'paper';
import { emitter } from '../emitter';
import { layers } from '../layers';

export const modals: Array<paper.Group> = [];

const ACNH_FONT = '"Hiragino Maru Gothic ProN", "Yuanti SC", "PingFang SC", "TTNorms", sans-serif';

export function renderModal(
  name: string,
  width: number,
  height: number,
  onDismiss,
  options?: {fullscreen?: boolean}
): paper.Group {
  const fullscreen = options?.fullscreen ?? false;

  layers.modalLayer.activate();

  const group = new Group();

  const darkFill = new Path.Rectangle(new Rectangle(0, 0, 1, 1));
  darkFill.fillColor = new Color(0.21, 0.16, 0.11, 0.44);
  darkFill.onMouseUp = onDismiss;

  const modal = new Path();
  modal.fillColor = new Color('#fffdf5');
  modal.strokeColor = new Color('#e4d8bc');
  modal.strokeWidth = 3;
  modal.shadowColor = new Color(0.29, 0.22, 0.13, 0.28);
  modal.shadowBlur = 24;
  modal.shadowOffset = new Point(0, 10);
  modal.onMouseEnter = function () {
    group.data.text.content = name;
  };

  const modalContents = new Group();
  modalContents.applyMatrix = false;
  modalContents.pivot = new Point(0, 0);
  modalContents.data = {
    addElement() {},
  };

  function resize() {
    const topLeft = new Point(0, 0);
    const center = new Point(view.bounds.width * view.scaling.x / 2, view.bounds.height * view.scaling.y / 2);
    const bottomRight = new Point(view.bounds.width * view.scaling.x, view.bounds.height * view.scaling.y);

    darkFill.bounds = new Rectangle(topLeft, bottomRight);

    if (fullscreen) {
      modal.segments = new Path.Rectangle(new Rectangle(
        width, height, bottomRight.x - width * 2, bottomRight.y - height * 2),
        new Size(46, 46)).segments;
      modal.closed = true;
    }
    else if (!modal || modal.segments.length == 0) {
      modal.segments = new Path.Rectangle(new Rectangle(
        center.x - width / 2,
        center.y - height / 2, width, height),
        new Size(46, 46)).segments;
      modal.closed = true;
    }
    modal.position = center;
    modalContents.position = modal.bounds.topLeft.add(new Point(40, 120));

    group.data.width = modal.bounds.width - 40 * 2;
    group.data.height = modal.bounds.height - 120 - 40;
    group.data.contents = modalContents;
  }
  emitter.on('resize', resize);
  resize();

  const text = new PointText(new Point(group.data.width / 2, -48));
  text.justification = 'center';
  text.content = name;
  text.fontSize = 20;
  text.fontWeight = 'bold';
  text.fontFamily = ACNH_FONT;
  text.fillColor = new Color('#433223');
  modalContents.addChild(text);

  const statusBar = new Raster('static/img/ui-phonestatus.png');
  statusBar.scaling = new Point(0.35, 0.35);
  statusBar.position = new Point(group.data.width / 2 - 10, -93);
  modalContents.addChild(statusBar);

  const time = new PointText(new Point(group.data.width / 2, -90));
  time.justification = 'center';
  time.fontSize = 12;
  time.fontWeight = 'bold';
  time.fontFamily = ACNH_FONT;
  time.fillColor = new Color('#b5a48a');
  time.content = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  setInterval(() => {
    time.content = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, 10000);
  modalContents.addChild(time);

  group.addChildren([darkFill, modal, modalContents]);

  group.data.text = text;

  modals.push(group);
  group.data.isShown = function() { return group.opacity > 0.8; };
  group.data.show = function(isShown) {
    modals.forEach(function (modalItem) {
      const show = isShown && modalItem == group;
      const targetOpacity = show ? 1 : 0;
      if (modalItem.opacity != targetOpacity)
        modalItem.tweenTo({opacity: targetOpacity}, 200);
      modalItem.locked = !show;
    });
    emitter.emit('editorUiChanged');
  }

  return group;
}
