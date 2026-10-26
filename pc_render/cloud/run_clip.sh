#!/bin/bash
# usage: run_clip.sh <outdir> <shots...>
OUT=$1; shift
declare -A R=( [1]="0:39" [2]="39:102" [3]="102:164" [4]="164:189" [5]="189:224" [6]="224:264" [7]="264:292" [8]="292:317" )
for k in "$@"; do IFS=: read a b <<< "${R[$k]}"; node cdriver.mjs shot$k $OUT 720 1280 range:$a:$b:30; done
