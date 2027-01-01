A(){ echo "[\"$1\",\"/rb/Avatars/$2/$3/Export/$3.fbx\",\"$4\"]"; }
L1="[$(A f03 Adults Female_Adult_03 f),$(A f07 Adults Female_Adult_07 f),$(A f08 Adults Female_Adult_08 f),$(A f09 Adults Female_Adult_09 f),$(A f14 Adults Female_Adult_14 f),$(A cf Children Female_Child_01 f)]"
L2="[$(A m05 Adults Male_Adult_05 m),$(A m07 Adults Male_Adult_07 m),$(A m08 Adults Male_Adult_08 m),$(A m10 Adults Male_Adult_10 m),$(A m13 Adults Male_Adult_13 m),$(A m15 Adults Male_Adult_15 m)]"
L3="[$(A m17 Adults Male_Adult_17 m),$(A cm Children Male_Child_01 m),$(A sec Professions Security_Male_01 m),[\"horse\",\"/rb/Animals/Horse_Brown_Saddle_01/Export/Horse_Brown_Saddle_01.fbx\",\"\"],[\"dog\",\"/rb/Animals/Dog_Beagle_01/Export/Dog_Beagle_01.fbx\",\"\"],[\"dog2\",\"/rb/Animals/Dog_GermanShepard_01/Export/Dog_GermanShepard_01.fbx\",\"\"],[\"cow\",\"/rb/Animals/Cow_Brown_01/Export/Cow_Brown_01.fbx\",\"\"]]"
for i in 1 2 3; do v=L$i; timeout 100 node avbake.js "${!v}" > b$i.log 2>&1 & done; wait
