$out = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\_claude_ps.txt'
Get-Process | Where-Object { $_.ProcessName -match 'Roblox' } | Select-Object Id, ProcessName, MainWindowTitle, StartTime | Out-String -Width 200 | Out-File $out -Encoding utf8
