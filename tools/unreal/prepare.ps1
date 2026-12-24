# Rebuild FBX, texture, camera and audio sources. Does not change the Blender masters.
param(
    [string]$Blender='G:\soft\blender\blender.exe',
    [string]$Python='python'
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location -LiteralPath $root
New-Item -ItemType Directory -Path 'dist/work/ue5','dist/unreal' -Force|Out-Null
foreach($job in @('export_scene','courtyard','edges','verify_fbx')){
    $log="dist/work/ue5/$job.log"
    & $Blender --background --factory-startup --python-exit-code 1 --python "tools/unreal/$job.py" *> $log
    if($LASTEXITCODE -ne 0){Get-Content -LiteralPath $log -Last 22;throw "$job failed"}
    Get-Content -LiteralPath $log|Select-String -Pattern '^DONE |^STAGE COMPLETE|^TRAILS|^FBX CHECKS'|Select-Object -ExpandProperty Line
}
& $Python -X utf8 tools/unreal/score_cut.py
if($LASTEXITCODE -ne 0){throw 'Sound pre-mix failed'}
& "$PSScriptRoot/duel_assets.ps1" -Rebake -ArtOnly -Blender $Blender -Python $Python
& $Python -X utf8 tools/unreal/verify_sources.py
if($LASTEXITCODE -ne 0){throw 'Source check failed'}

