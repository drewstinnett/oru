#!/bin/bash
# Renders the plates in ../plates. BLENDER=/path/to/Blender ./render.sh [name ...]   (no names: all of them, about a minute or two each)
# Needs Blender 4.5 LTS and ffmpeg with libwebp. The pages and CI use the finished posters and never run this.
set -eo pipefail
cd "$(dirname "$0")"
: "${BLENDER:=blender}"; export PYTHONDONTWRITEBYTECODE=1
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p ../plates
webp() { ffmpeg -v error -y "${@:3}" -frames:v 1 -c:v libwebp -quality "$2" "../plates/$1.webp"; }
run() { "$BLENDER" -b --python-exit-code 1 --python "$@" > "$tmp/log" 2>&1 || { tail -20 "$tmp/log"; exit 1; }; }
[ $# -gt 0 ] || set -- realistic western pair noir eyes vhs grindhouse snarl silent arthouse shades passenger
for n in "$@"; do
  case $n in
    realistic)
      run sky.py -- "$tmp/sky.png" 1200
      run realistic.py -- "$tmp/fg.png" 1200 110
      webp "$n" 93 -i "$tmp/sky.png" -i "$tmp/fg.png" -filter_complex overlay=format=auto ;;
    eyes|shades|passenger|snarl) run plates.py -- "$tmp/$n.png" 1000 64 1 "$n"; webp "$n" 90 -i "$tmp/$n.png" ;;
    *) run plates.py -- "$tmp/$n.png" 1200 64 1 "$n"; webp "$n" 90 -i "$tmp/$n.png" ;;
  esac
  echo "$n"
done
