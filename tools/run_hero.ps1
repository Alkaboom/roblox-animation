param([string]$shot = 'hero', [string]$tag = 'pc_r2', [string]$still = '1.6,2.6,3.5', [int]$w = 1080, [int]$h = 1920)
$root = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation'
Set-Location "$root\gneef3d"
if (-not (Test-Path node_modules\three)) { npm install --no-audit --no-fund *> npm_install.log }
Set-Location "$root\pc_render"
node gneef_driver.mjs $shot "$root\renders\$tag\$($shot)_%d.jpg" --still $still --w $w --h $h *> "$root\renders\$($tag)_$($shot).log"
