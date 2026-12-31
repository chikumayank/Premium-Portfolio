# Talking-head cut (73 sec, 1080x1920, 30 fps)

`tl.py` cut list · `aud.py` voice clean-up · `shots.py` product shots and words behind the head · `base.py` picture (person mask, room blur, grade) · `cap.py` captions and numbers · `mix.py` sound · `cut.sh` final encode

Order: `aud.py`, `runb.sh`, `fin.sh`, `cut.sh`. The camera recordings, Apple footage, stock clips and the finished video are not kept in this public repository. Person mask: MediaPipe selfie multiclass model. Cut points come from a Whisper transcript.
