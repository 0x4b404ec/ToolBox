<#
.SYNOPSIS
  Registers a "new note" item in the Windows desktop context menu.

.DESCRIPTION
  Uses a HKCU shell verb instead of a COM shell extension.
  A COM extension needs a registered DLL and must be unregistered on every upgrade;
  a verb is one registry key, current-user only, no admin rights needed.

  Trade-off: the item shows up as a top-level menu entry. Merging it into the
  built-in "New" submenu requires an IShellExtInit/IContextMenu handler, which is
  exactly the COM path we are avoiding.

  Key: HKCU\Software\Classes\DesktopBackground\Shell\ToolBoxNewNote
  Remove with uninstall-desktop-menu.ps1.

  NOTE: this file is deliberately pure ASCII. Windows PowerShell 5.1 reads
  BOM-less scripts as ANSI, and non-ASCII comments break parsing there.

.PARAMETER ExePath
  Path to ToolBox.exe. Defaults to the per-user install location.

.EXAMPLE
  .\install-desktop-menu.ps1
  .\install-desktop-menu.ps1 -ExePath 'D:\Apps\ToolBox\ToolBox.exe'
#>
[CmdletBinding()]
param(
    [string]$ExePath = (Join-Path $env:LOCALAPPDATA 'Programs\ToolBox\ToolBox.exe')
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $ExePath)) {
    throw "ToolBox.exe not found: $ExePath. Pass -ExePath with the real location."
}

$resolvedExe = (Resolve-Path -LiteralPath $ExePath).Path
$keyPath = 'HKCU:\Software\Classes\DesktopBackground\Shell\ToolBoxNewNote'

# Menu label "new note" (xin jian bian qian), written as code points so this
# script stays ASCII and behaves the same in PowerShell 5.1 and 7.
$menuLabel = -join [char[]](0x65B0, 0x5EFA, 0x4FBF, 0x7B7E)

New-Item -Path $keyPath -Force | Out-Null
New-Item -Path (Join-Path $keyPath 'command') -Force | Out-Null

Set-ItemProperty -Path $keyPath -Name '(Default)' -Value $menuLabel
Set-ItemProperty -Path $keyPath -Name 'Icon' -Value $resolvedExe
# Near the top: a create action should not be buried at the bottom of the menu.
Set-ItemProperty -Path $keyPath -Name 'Position' -Value 'Top'

# Quotes are required: an unquoted path containing spaces breaks the launch.
Set-ItemProperty -Path (Join-Path $keyPath 'command') -Name '(Default)' -Value "`"$resolvedExe`" --new-note"

Write-Host "Registered desktop context menu: $keyPath"
Write-Host "Target: $resolvedExe --new-note"
