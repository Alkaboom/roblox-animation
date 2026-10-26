# Copy library files (saved by read_project_file into tool-results) into the PC folder, per sync_manifest.txt (blob|dest)
$tr = 'C:\Users\username\.claude\projects\C--Users-tusha-Desktop-CLAUDE-USE-THIS\c0040f01-2f34-464a-aa9c-a9824e9c1794\tool-results'
$root = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation'
Get-Content "$root\tools\sync_manifest.txt" | Where-Object { $_ -match '\|' } | ForEach-Object {
  $b, $d = $_.Split('|')
  $dst = Join-Path $root $d
  New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
  Copy-Item (Join-Path $tr $b) $dst -Force
}
