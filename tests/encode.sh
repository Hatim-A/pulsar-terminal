#!/usr/bin/env bash
set -euo pipefail
ffmpeg -loglevel error -y -f concat -safe 0 -i captures/movie/frames.txt \
 -filter_complex "[0:v]fps=10,scale=960:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" \
 -loop 0 docs/demo.gif
