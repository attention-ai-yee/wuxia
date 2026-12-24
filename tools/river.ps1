param(
    [string]$Godot = 'G:/godot/Godot_v4.7.1-stable_win64_console.exe',
    [string]$Output = 'dist/river/Win64'
)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
    $target = (New-Item -ItemType Directory -Force -Path $Output).FullName
    $license = New-Item -ItemType Directory -Force -Path (Join-Path $target 'licenses')
    & $Godot --headless --path jianghu --import
    if ($LASTEXITCODE) { throw 'Godot import failed' }
    $world = & $Godot --headless --path jianghu --script res://test_world.gd --quit-after 2
    $world
    if ($LASTEXITCODE -or $world -notcontains 'PASS world') { throw 'World simulation test failed' }
    $combat = & $Godot --headless --path jianghu --script res://test_manual.gd --quit-after 2
    $combat
    if ($LASTEXITCODE -or $combat -notcontains 'PASS manual') { throw 'Combat test failed' }
    $routes = & $Godot --headless --path jianghu --script res://test_routes.gd --quit-after 2
    $routes
    if ($LASTEXITCODE -or $routes -notcontains 'Navigation failures 0') { throw 'Map routes test failed' }
    & $Godot --headless --path jianghu --export-release 'Windows Desktop' (Join-Path $target 'Jianghu.exe')
    if ($LASTEXITCODE) { throw 'Godot export failed' }
    Copy-Item -Path 'game/Godot-*.txt','jianghu/fonts/OFL*.txt','art/audio/VSCO-LICENSE.txt','art/audio/CREDITS.txt' -Destination $license.FullName
    Copy-Item -LiteralPath 'jianghu/说明.md' -Destination (Join-Path $target '玩法说明.txt')
    Get-ChildItem -LiteralPath $target | Select-Object Name,Length
} finally {
    Pop-Location
}
