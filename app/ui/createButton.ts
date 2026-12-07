import paper from 'paper';

type buttonOptions = {
  alpha?: number
  highlightedColor?: paper.Color
  selectedColor?: paper.Color
  disabledColor?: paper.Color
  strokeColor?: paper.Color
  selectedStrokeColor?: paper.Color
  hoverScale?: number
};

const ACNH_HOVER_BG = new paper.Color('#eaf7ef');
const ACNH_HOVER_STROKE = new paper.Color('#9bd2b7');
const ACNH_SELECTED_BG = new paper.Color('#f7dc73');
const ACNH_SELECTED_STROKE = new paper.Color('#d4961d');
const ACNH_PRESSED_BG = new paper.Color('#f2be42');

export function createButton(item, buttonSize: number, onClick, options?: buttonOptions) {
  const alpha = options?.alpha ?? 0.0001;
  const highlightedColor = options?.highlightedColor?.clone() ?? ACNH_HOVER_BG.clone();
  const selectedColor = options?.selectedColor?.clone() ?? ACNH_SELECTED_BG.clone();
  const disabledColor = options?.disabledColor?.clone() ?? null;
  const hoverStroke = options?.strokeColor?.clone() ?? ACNH_HOVER_STROKE.clone();
  const selectedStroke = options?.selectedStrokeColor?.clone() ?? ACNH_SELECTED_STROKE.clone();
  const hoverScale = options?.hoverScale ?? 1.07;

  const group = new paper.Group();

  const button = new paper.Path.Circle(new paper.Point(0, 0), buttonSize);
  button.strokeWidth = 2;

  group.applyMatrix = false;
  // Keep child index 0 = button backing, index 1 = item (required by construction updateMenuButtonIcon)
  group.addChildren([button, item]);

  function updateVisual(btn: paper.Path.Circle) {
    btn.fillColor =
      (group.data.disabled && disabledColor) ? disabledColor.clone()
      : group.data.pressed ? (options?.selectedColor ? selectedColor.clone() : ACNH_PRESSED_BG.clone())
      : group.data.selected ? selectedColor.clone()
      : highlightedColor.clone();

    if (group.data.disabled) {
      btn.fillColor.alpha = disabledColor ? 0.55 : alpha;
      btn.strokeColor = null;
      btn.shadowColor = null;
    } else if (group.data.selected) {
      btn.fillColor.alpha = 1;
      btn.strokeColor = selectedStroke.clone();
      btn.shadowColor = new paper.Color(0.68, 0.50, 0.14, 0.28);
      btn.shadowBlur = 0;
      btn.shadowOffset = new paper.Point(0, 2);
    } else if (group.data.pressed) {
      btn.fillColor.alpha = 0.85;
      btn.strokeColor = selectedStroke.clone();
      btn.shadowColor = null;
    } else if (group.data.hovered) {
      btn.fillColor.alpha = 1;
      btn.strokeColor = hoverStroke.clone();
      btn.shadowColor = new paper.Color(0.24, 0.54, 0.39, 0.18);
      btn.shadowBlur = 0;
      btn.shadowOffset = new paper.Point(0, 2);
    } else {
      btn.fillColor.alpha = alpha;
      btn.strokeColor = alpha > 0.2 ? new paper.Color('#e4d8bc') : null;
      btn.shadowColor = null;
    }

    const baseScale = group.data.baseScale ?? 1;
    const targetScale =
      group.data.disabled ? baseScale
      : group.data.pressed ? baseScale * 0.92
      : group.data.hovered ? baseScale * hoverScale
      : baseScale;
    if (group.data.animateScale !== false && Math.abs(group.scaling.x - targetScale) > 0.005) {
      group.tweenTo({ scaling: new paper.Point(targetScale, targetScale) }, { duration: 110, easing: 'easeOutCubic' });
    }
  }

  group.data = {
    selected: false,
    hovered: false,
    pressed: false,
    disabled: false,
    baseScale: 1,
    animateScale: true,
    select(isSelected) {
      group.data.selected = isSelected;
      updateVisual(button);
    },
    hover(isHover) {
      group.data.hovered = isHover;
      updateVisual(button);
    },
    press(isPressed) {
      group.data.pressed = isPressed;
      updateVisual(button);
    },
    disable(isDisabled) {
      group.data.disabled = isDisabled;
      item.opacity = isDisabled ? 0.38 : 1;
      updateVisual(button);
      if (isDisabled) {
        group.data.hover(false);
      }
    },
  };
  updateVisual(button);

  group.onMouseEnter = function () {
    if (group.data.disabled) {
      return;
    }
    if (!group.data._baseScaleCaptured) {
      group.data.baseScale = group.scaling.x || 1;
      group.data._baseScaleCaptured = true;
    }
    if (paper.view?.element) {
      paper.view.element.style.cursor = 'pointer';
    }
    group.data.hover(true);
  };
  group.onMouseLeave = function () {
    if (paper.view?.element && paper.view.element.style.cursor === 'pointer') {
      paper.view.element.style.cursor = '';
    }
    if (group.data.disabled) {
      return;
    }
    group.data.press(false);
    group.data.hover(false);
  };
  group.onMouseDown = function () {
    if (group.data.disabled) {
      return;
    }
    group.data.press(true);
  };
  group.onMouseUp = function (event) {
    if (group.data.disabled) {
      return;
    }
    if (group.data.pressed) {
      onClick(event, group);
    }
    group.data.press(false);
  };
  return group;
}
