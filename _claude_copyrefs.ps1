$src = 'C:\Users\username\.claude\projects\C--Users-tusha-Desktop-CLAUDE-USE-THIS\c0040f01-2f34-464a-aa9c-a9824e9c1794\tool-results'
$dst = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\refs'
New-Item -ItemType Directory -Force $dst | Out-Null
$map = @{
  'mcp-hearthbot-blob-1792896419849-3iaehj.md'  = 'gneef_character_breakdown.md'
  'mcp-hearthbot-blob-1792896420618-uteasl.bin' = 'gneef_10s_shots.jpg'
  'mcp-hearthbot-blob-1792896421426-b4x8ma.bin' = 'recreate10_vs_gneef_r5.jpg'
  'mcp-hearthbot-blob-1792896422227-s5grq6.bin' = 'ref_hero_sheet.jpg'
  'mcp-hearthbot-blob-1792896423223-l81mj2.bin' = 'gneef_vs_ours_faces.jpg'
}
foreach ($k in $map.Keys) { Copy-Item (Join-Path $src $k) (Join-Path $dst $map[$k]) -Force }
Get-ChildItem $dst -Name | Out-File "$dst\_copied.txt" -Encoding utf8
