# Captures the whole screen to docs/evidence/kiro/<name>.png (evidence screenshots during a Kiro session).
#   powershell -NoProfile -File scripts/kiro/screenshot.ps1 h4-firing
param([Parameter(Mandatory = $true)][string]$Name)
$dir = Join-Path $PSScriptRoot "..\..\docs\evidence\kiro"
New-Item -ItemType Directory -Force $dir | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$b = [System.Windows.Forms.SystemInformation]::VirtualScreen
$img = New-Object System.Drawing.Bitmap $b.Width, $b.Height
$g = [System.Drawing.Graphics]::FromImage($img)
$g.CopyFromScreen($b.Left, $b.Top, 0, 0, $img.Size)
$out = Join-Path (Resolve-Path $dir) "$Name.png"
$img.Save($out)
$g.Dispose(); $img.Dispose()
Write-Output "saved $out"
