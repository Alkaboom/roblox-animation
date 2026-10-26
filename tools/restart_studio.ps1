param([string]$place = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\studio\gneef_set.rbxlx')
Get-Process RobloxStudioBeta -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 3
$exe = Get-ChildItem "$env:LOCALAPPDATA\Roblox\Versions" -Recurse -Filter RobloxStudioBeta.exe | Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
Start-Process $exe -ArgumentList "-task EditFile -localPlaceFile `"$place`""
