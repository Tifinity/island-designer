import paper from 'paper';
import { objectMap } from '../helpers/objectMap';

export type Options = {
  columnSpacing?: number;
  extraColumns?: number;
  extraRows?: number;
  horizontal?: boolean;
  margin?: number;
  noPointer?: boolean;
  perColumn?: number;
  spacing?: number;
};

export function createMenu(items, options: Options): paper.Group {
  const itemsCount = Object.keys(items).length;
  const spacing = !options.spacing ? 50 : options.spacing;
  const perColumn = !options.perColumn ? itemsCount : options.perColumn;
  const extraColumns = !options.extraColumns ? 0 : options.extraColumns;
  const extraRows = !options.extraRows ? 0 : options.extraRows;
  const columnSpacing = !options.columnSpacing ? 60 : options.columnSpacing;
  const horizontal = !options.horizontal ? false : options.horizontal;
  const noPointer = !options.noPointer ? false : options.noPointer;
  const margin = !options.margin ? 35 : options.margin;
  let i = 0;
  const iconMenu = new paper.Group();

  const columns = Math.ceil(itemsCount / perColumn) + extraColumns;

  const menuLongPosition = -margin;
  const menuShortPosition = -0.5 * columnSpacing;
  const menuLongDimension = 2 * margin + spacing * (perColumn - 1 + extraRows);
  const menuShortDimension = columnSpacing * columns;
  const backing = new paper.Path.Rectangle(
    new paper.Rectangle(
      horizontal ? menuLongPosition : menuShortPosition,
      horizontal ? menuShortPosition : menuLongPosition,
      horizontal ? menuLongDimension : menuShortDimension,
      horizontal ? menuShortDimension : menuLongDimension,
    ),
    new paper.Size(
      Math.min(columnSpacing / 2, 26),
      Math.min(columnSpacing / 2, 26),
    ),
  );
  backing.fillColor = new paper.Color('#fffdf5');
  backing.strokeColor = new paper.Color('#e4d8bc');
  backing.strokeWidth = 2;
  backing.shadowColor = new paper.Color(0.24, 0.36, 0.30, 0.20);
  backing.shadowBlur = 12;
  backing.shadowOffset = new paper.Point(0, 4);

  let triangle: paper.Path.RegularPolygon;
  let triangleBorder: paper.Path.RegularPolygon;
  if (!noPointer) {
    triangleBorder = new paper.Path.RegularPolygon(new paper.Point(0, 0), 3, 15);
    triangleBorder.fillColor = new paper.Color('#e4d8bc');
    triangleBorder.rotate(-90);
    triangleBorder.scale(0.52, 1);
    triangleBorder.position = triangleBorder.position.subtract(
      new paper.Point(30 + 4.5, 0),
    );

    triangle = new paper.Path.RegularPolygon(new paper.Point(0, 0), 3, 13.5);
    triangle.fillColor = new paper.Color('#fffdf5');
    triangle.rotate(-90);
    triangle.scale(0.5, 1);
    triangle.position = triangle.position.subtract(
      new paper.Point(30 + 2.5, 0),
    );
    iconMenu.addChildren([triangleBorder, backing, triangle]);
  } else {
    triangle = new paper.Path();
    triangleBorder = new paper.Path();
    iconMenu.addChildren([backing, triangle]);
  }

  const buttonMap = objectMap(items, (item) => {
    const column = Math.floor(i / perColumn);
    const buttonLongDimension = spacing * (i - column * perColumn);
    const buttonShortDimension = columnSpacing * (column + extraColumns);
    item.position = new paper.Point(
      horizontal ? buttonLongDimension : buttonShortDimension,
      horizontal ? buttonShortDimension : buttonLongDimension,
    );
    iconMenu.addChild(item);
    i += 1;
    return item;
  });

  iconMenu.data = {
    buttonMap,
    update(selectedButton: string) {
      Object.keys(buttonMap).forEach((name) => {
        buttonMap[name].data.select(name === selectedButton);
      });
    },
    setPointer(distance: number) {
      triangle.position = triangle.position.add(new paper.Point(0, distance));
      if (!noPointer) {
        triangleBorder.position = triangleBorder.position.add(new paper.Point(0, distance));
      }
    },
  };

  return iconMenu;
}
