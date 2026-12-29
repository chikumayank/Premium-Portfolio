cd "$(dirname "$0")"; export IPHONE_USD=$(find $PWD/../v2/usd/x_iphone -name '*.usdc'|head -1) MAC_USD=$(find $PWD/../v2/usd/x_macbook -name '*.usdc'|head -1)
r(){ mkdir -p out/$1; ../v2/venv/bin/python film.py -- $1 $PWD/out/$1/ 10 67 "list(range(0,$2,2))" >> all.log 2>&1; }
r ms 84; r pb 84; r a1 114; r r0 66; r r1 56; r r2 60; r a2 66; r a3 70; r a4 114; r pn 128; r b1 84; r b2 108; echo ALLDONE >> all.log
