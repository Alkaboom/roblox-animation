$out = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\_claude_studio.txt'
$hits = @()
foreach ($base in @("$env:LOCALAPPDATA\Roblox\Versions", "${env:ProgramFiles(x86)}\Roblox\Versions", "$env:ProgramFiles\Roblox\Versions")) {
  if (Test-Path $base) { $hits += Get-ChildItem $base -Recurse -Filter RobloxStudioBeta.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName }
}
$hits | Out-File $out -Encoding utf8
Get-Process RobloxStudioBeta -ErrorAction SilentlyContinue | Select-Object Id, MainWindowTitle | Out-String | Out-File $out -Append -Encoding utf8
