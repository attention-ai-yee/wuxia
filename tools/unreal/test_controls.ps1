# Run locally in UE's normal game process with Enhanced Input commands.
# The test controller and level are under /Game/LocalSurvey, outside the release package.
param(
    [ValidateSet('Street','Inn','Shop')][string]$Route='Street',
    [string]$EngineRoot='G:\UE_5.9',
    [string]$Python='python'
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$project=Join-Path $root 'unreal/Qingxi'
$descriptor=Join-Path $project 'Qingxi.uproject'
$bin=Join-Path $EngineRoot 'Engine/Binaries/Win64/UnrealEditor.exe'
$dir=Join-Path $project 'Saved/Jianyin'
$testScript=Join-Path $PSScriptRoot 'input_stage.py'
if (!(Test-Path "$dir/player.json")){throw 'Generate the player maps before testing.'}
$variant=if($Route -eq 'Street'){''}else{$Route}
$metadata=Join-Path $dir ("probe_map$variant.txt")
$sourceLog=Join-Path $dir ("Test$($Route)Build.log")
$runLog=Join-Path $dir ("Test$($Route)Game.log")
$envTable=@{}
foreach ($k in 'OS','PROCESSOR_ARCHITECTURE','PROCESSOR_IDENTIFIER','PROCESSOR_LEVEL','PROCESSOR_REVISION','NUMBER_OF_PROCESSORS'){
    $value=[Environment]::GetEnvironmentVariable($k,'Machine')
    if($value -and ![Environment]::GetEnvironmentVariable($k,'Process')){$envTable[$k]=$value}
}
function Invoke-QingxiTest([string[]]$Options) {
    $cli=@($descriptor)+$Options+@('-RenderOffscreen','-NoSound','-Unattended','-NoP4','-NoSplash','-NoLiveCoding','-NoRestoreOpenAssetTabs')
    $job=Start-Process -FilePath $bin -ArgumentList ($cli |ForEach-Object {'"'+$_+'"'}) -WorkingDirectory $project -PassThru -WindowStyle Hidden -Environment $envTable
    Write-Host "UE $Route PID $($job.Id)"
    $job.WaitForExit()
    if ($job.ExitCode -ne 0){throw "Test process exited with $($job.ExitCode). See $dir"}
}
$start=(Get-Date).ToUniversalTime().AddSeconds(-1)
$argsBuild=@("-ExecutePythonScript=$testScript","-abslog=$sourceLog",'-nullrhi','-EnablePlugins=BlueprintToolsets,AnimBlueprintToolset')
if ($variant){$argsBuild+="-QingxiRoof=$variant"}
Invoke-QingxiTest $argsBuild
if ((Get-Item $metadata).LastWriteTimeUtc -lt $start){throw 'No new test level.'}
$entry=Get-Content -LiteralPath $metadata -Raw -Encoding utf8
if ($entry -notmatch '^/Game/LocalSurvey/L_InputCheck(Inn|Shop)?(_[0-9]+)?$'){throw 'Unexpected test map.'}
Invoke-QingxiTest @($entry,'-game','-preferNvidia','-windowed','-ForceRes','-ResX=1600','-ResY=900',"-abslog=$runLog",'-csvCaptureFrames=2730','-ExitAfterCsvProfiling','-ExecCmds=t.MaxFPS 60')
& $Python -X utf8 (Join-Path $PSScriptRoot 'assess_play.py') $runLog $Route
if ($LASTEXITCODE){throw "Movement checks failed for $Route"}

