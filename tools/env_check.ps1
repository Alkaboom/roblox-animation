$out = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation\tools\env_check.txt'
Get-Process RobloxStudioBeta -ErrorAction SilentlyContinue | Stop-Process -Force
$lines = @()
foreach ($p in @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")) {
  $lines += "$p : $(Test-Path $p)"
}
$lines += "npm: $(npm -v)"
$lines += (Get-CimInstance Win32_VideoController | ForEach-Object { "GPU: $($_.Name) $($_.DriverVersion)" })
$lines += "RAM GB: $([math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB,1))"
$lines += "CPU: $((Get-CimInstance Win32_Processor).Name)"
$lines | Out-File $out -Encoding utf8
