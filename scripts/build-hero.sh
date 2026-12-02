#!/usr/bin/env sh
# Rebuild the hero assets from the chest tattoo photo: the 3D city (dome, platform, debris, blocks)
# and its still fallback image.
set -e
cd "$(dirname "$0")"
python city3d.py ../assets-src/tattoo-skin.png ../public/models/city3d.bin
python preview_city.py ../public/models/city3d.bin ../assets-src/city-fallback.png 2.6 5.2 -0.7 48
python -c "from PIL import Image; Image.open('../assets-src/city-fallback.png').save('../public/models/backdrop.webp', quality=80)"
