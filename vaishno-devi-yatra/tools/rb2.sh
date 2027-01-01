A(){ echo "[\"$1\",\"/rb/Avatars/Adults/$2/Export/$2.fbx\",\"$3\"]"; }
timeout 100 node avbake.js "[$(A f02 Female_Adult_02 f),$(A f05 Female_Adult_05 f),$(A f11 Female_Adult_11 f),$(A f15 Female_Adult_15 f)]" & timeout 100 node avbake.js "[$(A m01 Male_Adult_01 m),$(A m02 Male_Adult_02 m),$(A m03 Male_Adult_03 m),$(A m20 Male_Adult_20 m)]" & wait
