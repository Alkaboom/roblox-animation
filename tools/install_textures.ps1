# Copy our generated textures into Studio's content folder so decals can use rbxasset://textures/gneef/<name>.png
$src = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\studio\textures'
$exe = Get-ChildItem "$env:LOCALAPPDATA\Roblox\Versions" -Recurse -Filter RobloxStudioBeta.exe | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$dst = Join-Path $exe.DirectoryName 'content\textures\gneef'
New-Item -ItemType Directory -Force $dst | Out-Null
Copy-Item "$src\*.png" $dst -Force
"$dst" | Out-File "$src\..\_installed_to.txt" -Encoding utf8
(Get-ChildItem $dst -Name) | Out-File "$src\..\_installed_to.txt" -Append -Encoding utf8
