<#
.SYNOPSIS
  Removes ToolBox entries from the Windows desktop context menu.

.DESCRIPTION
  Deletes the HKCU keys written by install-desktop-menu.ps1.
  Run this on uninstall or upgrade, otherwise menu entries pointing at a missing
  executable stay behind.

  NOTE: pure ASCII on purpose, see install-desktop-menu.ps1.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$root = 'HKCU:\Software\Classes\DesktopBackground\Shell'
$keys = @('ToolBoxNewNote', 'ToolBoxGantt')

foreach ($name in $keys) {
    $keyPath = Join-Path $root $name

    if (Test-Path -LiteralPath $keyPath) {
        Remove-Item -LiteralPath $keyPath -Recurse -Force
        Write-Host "Removed: $keyPath"
    }
    else {
        Write-Host "Not registered: $keyPath"
    }
}
