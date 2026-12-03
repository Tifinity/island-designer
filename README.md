# Happy Island Designer

[Open the editor](https://tifinity.github.io/island-designer/). This edition adds area editing to the MIT-licensed [Happy Island Designer project](https://github.com/eugeneration/HappyIslandDesigner).

Report bugs in the Issues tab or on the [Discord](https://discord.gg/EtaqD5H)

![screenshot](thumbnail.png)

## Features

* autosave
* undo/redo
* zooming
* Choose between flat icons or high quality renders for building icons
* Save an image of a map and load the image back in to recover your map (the map data is encoded in the image)
* Click the tool icon a second time to hide the pop out tool menu
* Brush size selector
* Line toggle buttons
* Mobile - pinch to zoom and two finger swipe to scroll
* Select a rectangular area and move or copy its terrain, paths, and objects together

### Area editing

1. Open a map and click **Area edit** at the top of the editor.
2. Drag across the map to select a rectangle. Objects are included when the center of their footprint is inside the selection.
3. Choose **Move** or **Copy** and drag from inside the selection. Release to place it. The preview snaps to whole tiles, and the entire selection must fit inside the map.

Each placement has one undo step. The destination terrain and paths are replaced, and objects already there are kept. A move clears the source terrain and paths, keeping the underlying grass on V2 maps. V2 coastline tiles stay in place.

Use **Save blueprint** on a selection to store reusable terrain, paths, and objects. In any map, open **Area edit → Blueprints**, load a saved blueprint, and click the map to place it. The blueprint library is shared across map slots in this browser.

After selecting an area, open **Annotations** to add a note. Click a note on the map to open **Area edit** and select the full area. Drag an edge or corner to adjust its bounds. Drag inside the selection with **Move** or **Copy** to take the notes along with the terrain and objects. Notes are saved with their map and included in blueprints saved from that area.

Use the three **Maps** buttons in the right toolbar to switch between independent autosaves. An empty slot opens a blank map. The previous single autosave is moved to map 1. Map PNG imports and the new-map menu apply to the active slot.

Run `python3 -m http.server 8788 --bind 127.0.0.1` from this directory to open the bundled editor at [localhost:8788](http://localhost:8788/).

### Hotkeys

* Hold `SHIFT` to draw straight lines
* Hold `ALT` and click a color to switch to it
* Hold `ALT` and scroll to zoom
* Hold `SPACEBAR` and drag to pan

## Known Issues

**Note that if you edit/compress the saved image, the encoded data will get corrupted.** If you're sharing a map, make sure to use an image host that doesn't compress the image.

The UI isn't really optimal for mobile, but at least it works.

The UI will be cut off if you hold your phone in landscape mode.

## FAQ

### The browser crashes every time I open it!

The autosave file might be corrupted. Open the browser console (hit `F12`) and run this command `editor.clearAutosave()` to remove your autosave file.

## Future Enahancements

* All the icons
* Island name banner
* Text labels
* UI overhaul
* Isometric view??

## Development

Once I saw that you could customize your island in the AC direct, I was inspired to make a tool that lets you make your own island. Several dozen hours of work later, I have this! This is an alpha build, so some things may be wonky, and the maps data may become incompatible with future versions.

Click here for [technical details](/docs/README-technical.md).

Click here for [local development info](/docs/README-localdev.md).
