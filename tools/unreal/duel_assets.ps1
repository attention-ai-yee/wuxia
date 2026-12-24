param(
    [string]$EngineRoot='G:\UE_5.9',
    [string]$Blender='G:\soft\blender\blender.exe',
    [string]$Python='python',
    [switch]$Rebake,
    [switch]$ArtOnly
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath "$PSScriptRoot/../..").Path
$proj="$root/unreal/Qingxi"
$out="$proj/SourceArt/Duel"
$log="$proj/Saved/Jianyin/DuelBuild.log"
if ($Rebake) {
    & $Blender --background --factory-startup --python-exit-code 1 --python "$PSScriptRoot/sword_art.py"
    if ($LASTEXITCODE) {throw 'Blender animation bake failed.'}
    $null=New-Item -Path "$proj/Content/Type" -ItemType Directory -Force
    & $Python -X utf8 "$PSScriptRoot/ui_type.py"
    if ($LASTEXITCODE) {throw 'Font preparation failed.'}
    foreach ($sample in 'cue','incoming','strike','strike_b','weight','wound','brace','final','gather','pursuit','evade','heal','good','reversal','chime','tile','tile_b','tile_c','ui') {
        Copy-Item -LiteralPath "$root/game/assets/audio/$sample.wav" -Destination "$out/JY_$sample.wav" -Force
    }
    & ffmpeg -nostdin -v error -y -i "$root/game/assets/audio/encounter.ogg" -c:a pcm_s16le "$out/JY_encounter.wav"
    if ($LASTEXITCODE) {throw 'Audio conversion failed.'}
}
if ($ArtOnly) {return}
$marker="$proj/Saved/Jianyin/duel.json"
$last=if(Test-Path -LiteralPath $marker){(Get-Item -LiteralPath $marker).LastWriteTimeUtc}else{[DateTime]::MinValue}
$argsUE=@("$proj/Qingxi.uproject","-ExecutePythonScript=$proj/Content/Python/build_duel.py","-AbsLog=$log",'-RenderOffscreen','-NoMessaging','-Unattended','-NoSound','-preferNvidia','-NoP4','-NoSplash','-NoLiveCoding','-NoRestoreOpenAssetTabs')
$run=Start-Process -FilePath "$EngineRoot/Engine/Binaries/Win64/UnrealEditor.exe" -ArgumentList $argsUE -WindowStyle Hidden -PassThru
$run.WaitForExit()
if ($run.ExitCode -or !(Test-Path -LiteralPath $marker) -or ($last -ge (Get-Item -LiteralPath $marker).LastWriteTimeUtc)){
    Get-Content -LiteralPath $log | Select-String -Pattern 'Python: Error|Fatal error|Error:' | Select-Object -Last 15
    throw "Editor import failed. See $log"
}
Get-Content -LiteralPath $marker -Tail 8
