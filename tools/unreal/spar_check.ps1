param(
    [ValidateSet('Practice','Master','Walk','Side','Stance','Flow','Footwork','Swap','Roof','Inn','Hop','Loadout','Guard','Charge','Light','Lose','Keys','Help')][string]$Route='Practice',
    [string]$Label='first',
    [string]$Package='',
    [string]$EngineRoot='G:\UE_5.9',
    [int]$Seconds=12,
    [int]$Width=1280,
    [int]$Height=720,
    [switch]$Night,
    [switch]$All,
    [switch]$Legs,
    [switch]$Audio,
    [switch]$DefaultEntry,
    [switch]$Silent,
    [switch]$SkipShots,
    [switch]$NullRhi
)
$ErrorActionPreference='Stop'
if ($Label -notmatch '^[A-Za-z0-9_-]+$') { throw 'Use a plain test label.' }
$root=(Resolve-Path "$PSScriptRoot/../..").Path
$project="$root/unreal/Qingxi"
$record=Get-Content -LiteralPath "$project/Saved/Jianyin/duel.json" -Raw|ConvertFrom-Json
$level=if ($Night) {$record.play_moon} else {$record.play_map}
$dir=New-Item "$root/dist/work/ue5/duel/$Label" -ItemType Directory -Force
$frames=$dir.FullName.Replace('\','/')
$log="$frames/game.log"
$gameArgs=@($level,'-game','-NoSplash','-NoP4','-NoLiveCoding','-NoMessaging','-NoRestoreOpenAssetTabs','-preferNvidia',
    '-unattended','-windowed','-ForceRes',"-ResX=$Width","-ResY=$Height",'-RenderOffscreen',"-AbsLog=$log",
    '-deterministic','-fps=30',"-JianTest=$Route")
if (!$SkipShots -and !$NullRhi) {$gameArgs+="-JianFrames=$frames"}
if ($NullRhi) {$gameArgs+='-nullrhi'}
if ($All) {$gameArgs+='-JianEveryFrame'}
if ($Legs) {$gameArgs+='-JianLegs'}
if ($Audio) {
    if ($SkipShots -or $NullRhi -or $Silent) {throw 'Audio capture needs a render pass with sound enabled.'}
    $gameArgs+='-DeterministicAudio'
    $gameArgs+="-seconds=$Seconds"
    $gameArgs+="-JianMix=$($Seconds*30-16)"
} else {
    $gameArgs+='-benchmark'
    $gameArgs+="-benchmarkseconds=$Seconds"
}
if ($Silent -or $NullRhi) {$gameArgs+='-NoSound'}
if ($Package) {
    if ($DefaultEntry) { $gameArgs=@($gameArgs | Select-Object -Skip 1) }
    $exe=(Resolve-Path -LiteralPath $Package).Path
} else {
    $exe="$EngineRoot/Engine/Binaries/Win64/UnrealEditor.exe"
    $gameArgs=@("$project/Qingxi.uproject")+$gameArgs
}
$run=Start-Process -FilePath $exe -ArgumentList $gameArgs -WindowStyle Hidden -PassThru
if (!$run.WaitForExit(330000)) {throw "Game test $Label still running with PID $($run.Id)"}
if (!(Test-Path -LiteralPath $log)) {throw "Missing game log $log"}
$marks=Select-String -Path $log -SimpleMatch '[Sword] FRAME '
Get-Content $log | Select-String -Pattern 'Fatal error|Assertion failed|Ensure condition failed|\[Sword\] (READY|START|VICTORY|DEFEAT|ROAM)' | Select-Object -Last 10
$marks | Select-Object -Last 1
if ($run.ExitCode -or !$marks) {throw "Game test failed ($($run.ExitCode)), see $log"}
if ($Route -eq 'Swap') {
    $loads=@(Select-String -Path $log -SimpleMatch '[Sword] READY Map=')
    $moons=@($loads | Where-Object { $_.Line.Contains('L_SparNight_') })
    if ($loads.Count -ne 5 -or $moons.Count -ne $(if($Night){3}else{2})) {throw "Incomplete B/V travel test. See $log"}
}
if (!$NullRhi -and !$SkipShots -and !(Get-ChildItem -Path "$frames/Frame_*.png")) {throw "Screenshots missing from $frames"}
if ($Audio -and (!(Test-Path -LiteralPath "$frames/GameMix.wav") -or (Get-Item -LiteralPath "$frames/GameMix.wav").Length -lt 44100)){
    throw "Submix capture failed. See $log"
}
