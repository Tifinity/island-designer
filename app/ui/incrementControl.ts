import { Color, Group, Path, Point, PointText, Raster, Rectangle, Size } from "paper";
import { createButton } from "./createButton";


export function createIncrementComponents(onIncrement, onDecrement) {
  function incrementButton(path, onPress) {
    const icon = new Raster(path);
    icon.scale(0.45);
    return createButton(icon, 19, onPress, {
      highlightedColor: new Color('#eaf7ef'),
      selectedColor: new Color('#d7f2e5'),
    });
  }
  const increment = incrementButton('static/img/ui-plus.png', onIncrement);
  const decrement = incrementButton('static/img/ui-minus.png', onDecrement);

  const text = new PointText(new Point(0, 28));
  text.fontFamily = '"Hiragino Maru Gothic ProN", "Yuanti SC", "PingFang SC", "TTNorms", sans-serif';
  text.fontSize = 14;
  text.fontWeight = 'bold';
  text.fillColor = new Color('#5a4634');
  text.justification = 'center';

  return {
    increment: increment,
    decrement: decrement,
    text: text,
  };
}

export function createVerticalIncrementControl(increment, decrement, height, image, imageMargin) {

  const backingWidth = 42;
  height = height || 153;
  const backing = new Path.Rectangle(
    new Rectangle(new Point(-backingWidth / 2, 0), new Point(backingWidth / 2, height)),
    new Size(backingWidth / 2, backingWidth / 2));
  backing.fillColor = new Color('#f7f3e4');
  backing.strokeColor = new Color('#e4d8bc');
  backing.strokeWidth = 2;

  decrement.position = new Point(0, height - 20 - 1); // button radius and half stroke width
  increment.position = decrement.position.subtract(new Point(0, 40));

  image.bounds.topCenter = new Point(0, imageMargin);

  const group = new Group();
  group.addChildren([backing, increment, decrement, image]);
  return group;
}
