cd /tmp/claude-0/s/110074804016/scratchpad/rec; rm -f b0.mp4 b1.mp4 b2.mp4 b3.mp4
T=$(python3 -c "from tl import *;print(round(TOT*FPS))"); Q=$((T/4))
for i in 0 1 2 3; do e=$(( i==3 ? T : (i+1)*Q )); wv/bin/python base.py $((i*Q)) $e b$i.mp4 > b$i.log 2>&1 & done; wait
printf "file b0.mp4\nfile b1.mp4\nfile b2.mp4\nfile b3.mp4\n" > bl.txt; ffmpeg -v error -y -f concat -i bl.txt -c copy base.mp4; ffprobe -v error -show_entries format=duration -of csv=p=0 base.mp4; echo BASEDONE
