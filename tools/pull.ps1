# Copy a file the project library saved into tool-results to a named place in the PC folder.
param([string]$blob, [string]$dest)
$src = Join-Path 'C:\Users\username\.claude\projects\C--Users-tusha-Desktop-CLAUDE-USE-THIS\c0040f01-2f34-464a-aa9c-a9824e9c1794\tool-results' $blob
$dst = Join-Path 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation' $dest
New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
Copy-Item $src $dst -Force
