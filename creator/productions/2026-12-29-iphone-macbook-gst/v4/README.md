# v4 and later films

Current cut: `m10.json` and `finish10.py` (56 sec, new hook and ending). Before it: `m8.json` and `finish8.py` (53 sec, "The iPhone GST Trap"). It adds three clips to `edit6.py`: a slow iPhone turn, and Adobe Stock 745990795 and 879822854. Before it: clips from `edit6.py`, reordered by `m7.json`, finished by `finish7.py` (51 sec, iPhone example). Before it: `finish6.py` (57 sec, sale of a business asset within 5 years). Product shots are Apple's own footage only. `edit.py` and `finish.py` are the earlier 85-second cut.


- `film.py`: path-traced shots in Blender (`bpy`): documents on the desk, Apple pages on the phone, the sliced MacBook
- `all.sh`: renders every shot, skipping frames that exist · `edit.py`: cut list and speeds, then joins · `finish.py`: titles, captions, sound, final file
- Order: `bash all.sh`, `python3 edit.py`, `python3 finish.py`. Put `voice.wav` beside them to mix a voice in.
- The sliced iPhone shot and the shared sound and title code come from `../v3`.

The finished MP4, Apple's product films, 3D models and page textures are not in this public repository, because they are Apple's material. The scripts expect them in the working folder.

Prices were read on apple.com/in on 29 Dec 2026. The Act text is CBIC's copy updated to 30 Sep 2020 and the Rules text is CBIC's copy updated to 30 Oct 2018. Check the current text of sections 16, 17, 18(6) and rules 40, 43, 44 before posting.
