#!/bin/bash
# render the 6-view turnaround for the character in $1 (default hero) to out/ld_sheet.jpg
cd "$HOME/gneef" || exit
NODE_PATH=$(npm root -g) node driver.js lookdev out/ld_%d.jpg --still 0,1,2,3,4,5 --w 540 --h 960 2>&1 | grep -v "^still"
python3 -c "
from PIL import Image
ims=[Image.open(f'out/ld_{i}.jpg').crop((0,180,540,780)) for i in range(6)]
S=Image.new('RGB',(540*6,600))
for i,im in enumerate(ims): S.paste(im,(i*540,0))
S.save('out/ld_sheet.jpg',quality=88)"
