#!/bin/bash
# master.sh <in.wav> <out.mp3> [title] [track]: level to podcast loudness, limit, encode (24 kHz mono, constant 56 kbps so seeking is exact)
set -e
in="$1"; out="$2"
m=$(ffmpeg -hide_banner -nostats -i "$in" -af "acompressor=threshold=-24dB:ratio=2.2:attack=12:release=160:makeup=2,loudnorm=I=-17:TP=-1.5:LRA=8:print_format=json" -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$m" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -loglevel error -i "$in" -af "acompressor=threshold=-24dB:ratio=2.2:attack=12:release=160:makeup=2,loudnorm=I=-17:TP=-1.5:LRA=8:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=24000" -ac 1 -c:a libmp3lame -b:a 56k -compression_level 0 -id3v2_version 3 -write_xing 1 -metadata title="$3" -metadata artist="Passing Period" -metadata album="$4" -metadata track="$5" -metadata genre="Podcast" "$out"
