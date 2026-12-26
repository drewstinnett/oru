"""The two of them from behind, with everything bright in front of them. The posters use it as a silhouette.
Usage: BLENDER -b --python-exit-code 1 --python pair.py -- out.png 1200 64   (Blender 4.5 LTS), then
ffmpeg -i out.png -c:v libwebp -quality 90 ../plates/pair.webp"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *

oru_standing((-.42, 0, 0), n=11000)
Ember((.42, .05, 0), face=(-.62, .30, .42))
lamp('AREA', (0, 4, 1.6), 520, (1, .93, .85), 1.6, (0, 0, .8))
lamp('AREA', (-3, -3, 3), 22, (.55, .6, 1), 2, (0, 0, .3))
world((.5, .5, .8), .03)
shoot((0, -6.5, .75), (0, 0, .95), 2 * math.atan(1.25 / 6.5), aspect=1.0)
