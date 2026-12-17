# Workshop assets

These are the exact raster template layers and font bytes extracted from the
user's working Workshop HTML (revision 10). Layers originated from supplied
template/asset files, including front/back card PSDs, Realm templates, action
and power icon assets. No example cards, character illustrations, or full
reference images are included in this source repository. Custom artwork is
imported by the user at runtime and saved in their own `.villain` files.

- `layers.json` maps stable renderer keys to their relative paths and MIME
  types. When adding or replacing template layers, update this manifest.
- The renderer tints transparent masks nondestructively at runtime.
- Fonts are the supplied Esteban and Cabin faces. Their corresponding SIL
  Open Font License texts are in `fonts/`, copied from the uploaded font
  archives. The standalone build includes those licenses in HTML comments.

The development server serves these files directly. The standalone build
embeds the same bytes as data URLs; it does not resample template assets.
