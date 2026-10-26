$root = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation'
Get-ChildItem $root -Recurse -File -Force |
  Where-Object { $_.FullName -notmatch 'node_modules|\\.git\\|__pycache__' -and $_.Name -ne '.env.local' } |
  ForEach-Object { '{0,10}  {1}' -f $_.Length, $_.FullName.Substring($root.Length + 1) } |
  Out-File "$root\_claude_list.txt" -Encoding utf8
'node ' + (node -v) | Out-File "$root\_claude_list.txt" -Append -Encoding utf8
(python --version) | Out-File "$root\_claude_list.txt" -Append -Encoding utf8
(ffmpeg -version | Select-Object -First 1) | Out-File "$root\_claude_list.txt" -Append -Encoding utf8
