$t = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\tools'
Set-Location $t
python catalog_search.py "orange hair" any hair_orange.txt
python catalog_search.py "ginger messy hair" any hair_ginger.txt
python catalog_search.py "orange fluffy hair" any hair_fluffy.txt
python thumb_sheet.py hair_orange.txt sheet_orange.jpg 6
python thumb_sheet.py hair_ginger.txt sheet_ginger.jpg 6
python thumb_sheet.py hair_fluffy.txt sheet_fluffy.jpg 6
'done' | Out-File batch_done.txt
