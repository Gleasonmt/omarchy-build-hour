# Credits: Round Table 3D

| Asset | Source | Licence |
| --- | --- | --- |
| Omarchy logo (outlines read from `engine/omarchy-logo.js`, extruded in gold in Blender) | Omarchy, github.com/basecamp/omarchy | MIT |

Everything else is original: every model, material, light and animation was made for
this theme with Python scripts in Blender 5.0 (Cycles), written with Claude Code. No
downloaded models, textures, fonts or AI-generated images.

The scripts are in `blender/`. To make the art again, run them with a Python that has
Blender's `bpy` module, NumPy and Pillow:

    python blender/render_all.py final
    python blender/pack.py

| Script | Makes |
| --- | --- |
| `common.py` | materials, masonry, lights and camera shared by the rest |
| `exterior.py` | the castle, the valley and the front door |
| `hall.py` | the great hall, the classmates and the dragon |
| `knight.py` | Sir Rollo and the Round Table |
| `screen.py` | the tapestry, sky, clouds, flags, flames, snail and windmill sails |
