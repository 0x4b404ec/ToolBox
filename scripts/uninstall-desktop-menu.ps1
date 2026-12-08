<#
.SYNOPSIS
  Removes the "new note" item from the Windows desktop context menu.

.DESCRIPTION
  Deletes the HKCU key written by install-desktop-menu.ps1.
  Run this on uninstall or upgrade, otherwise a menu entry pointing at a missing
  executable stays behind.

  NOTE: pure ASCII on purpose, see install-desktop-menu.ps1.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$keyPath = 'HKCU:\Software\Classes\DesktopBackground\Shell\ToolBoxNewNote'

if (Test-Path -LiteralPath $keyPath) {
    Remove-Item -LiteralPath $keyPath -Recurse -Force
    Write-Host "Removed desktop context menu: $keyPath"
}
else {
    Write-Host 'Not registered, nothing to remove.'
}
