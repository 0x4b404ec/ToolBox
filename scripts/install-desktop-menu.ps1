<#
.SYNOPSIS
  Registers ToolBox entries in the Windows desktop context menu.

.DESCRIPTION
  Registers two shell verbs under HKCU (current user, no admin rights):
    - new note   -> ToolBox.exe --new-note
    - open gantt -> ToolBox.exe --gantt

  A verb is one registry key; a COM shell extension would need a registered DLL
  that must be unregistered on every upgrade. The trade-off is that both entries
  sit at the top level instead of inside the built-in "New" submenu, which would
  require IShellExtInit (the COM path we are avoiding).

  Keys:
    HKCU\Software\Classes\DesktopBackground\Shell\ToolBoxNewNote
    HKCU\Software\Classes\DesktopBackground\Shell\ToolBoxGantt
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
$root = 'HKCU:\Software\Classes\DesktopBackground\Shell'

# Menu labels are written as code points so this script stays ASCII.
#   0x65B0 0x5EFA 0x4FBF 0x7B7E = "new note"
#   0x6253 0x5F00 0x7518 0x7279 0x56FE = "open gantt"
$newNoteLabel = -join [char[]](0x65B0, 0x5EFA, 0x4FBF, 0x7B7E)
$ganttLabel = -join [char[]](0x6253, 0x5F00, 0x7518, 0x7279, 0x56FE)

$entries = @(
    @{ Key = 'ToolBoxNewNote'; Label = $newNoteLabel; Arg = '--new-note' },
    @{ Key = 'ToolBoxGantt'; Label = $ganttLabel; Arg = '--gantt' }
)

foreach ($entry in $entries) {
    $keyPath = Join-Path $root $entry.Key
    $commandPath = Join-Path $keyPath 'command'

    New-Item -Path $keyPath -Force | Out-Null
    New-Item -Path $commandPath -Force | Out-Null

    Set-ItemProperty -Path $keyPath -Name '(Default)' -Value $entry.Label
    Set-ItemProperty -Path $keyPath -Name 'Icon' -Value $resolvedExe
    # Near the top: create/open actions should not be buried at the bottom.
    Set-ItemProperty -Path $keyPath -Name 'Position' -Value 'Top'

    # Quotes are required: an unquoted path containing spaces breaks the launch.
    Set-ItemProperty -Path $commandPath -Name '(Default)' -Value "`"$resolvedExe`" $($entry.Arg)"

    Write-Host "Registered: $keyPath -> $resolvedExe $($entry.Arg)"
}
