param(
 [string] $Tag = '2.2.2',
 [string] $Godot = 'G:\godot\Godot_v4.7.1-stable_win64.exe',
 [string] $Project = '',
 [switch] $Clean,
 [switch] $Ink,
 [switch] $SkipTests
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
if (!$Project) { $Project=Join-Path $root 'game' }
if ($Tag -notmatch '^[a-zA-Z0-9._-]+$') {throw 'Bad package tag'}
if($Ink -and !$Tag.EndsWith('-ink')) { $Tag += '-ink' }
if($Tag.EndsWith('-ink')) { $Ink=$true }
$folder=Join-Path $root "dist\godot\$Tag-win64"
$logs=Join-Path $root 'dist\work'
New-Item -ItemType Directory -Path $folder,$logs -Force | Out-Null
if($Clean -or $Ink) {
    $work=Join-Path $logs ("build-$Tag-"+[Guid]::NewGuid().ToString('N').Substring(0,10))
    New-Item -ItemType Directory -Path $work | Out-Null
    Get-ChildItem -LiteralPath $Project -Force | Where-Object {$_.Name -ne '.godot'} | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Recurse -Destination $work
    }
    $Project=$work
    $Project | Set-Content -Encoding utf8 -LiteralPath (Join-Path $logs "$Tag-project.txt")
}
if($Ink) {
    $config=Join-Path $Project 'project.godot'
    $text=Get-Content -LiteralPath $config -Raw -Encoding utf8
    if(!$text.Contains('config/custom_user_dir_name="JianYinQingXi"')){throw 'Unexpected save directory'}
    $text.Replace('config/custom_user_dir_name="JianYinQingXi"','config/custom_user_dir_name="JianYinInkStudy211"').Replace('config/name="剑隐千山"','config/name="剑隐千山 · 水墨江湖"') | Set-Content -Encoding utf8 -LiteralPath $config -NoNewline
}
function Invoke-JianyinEngine([string]$Label,[string[]]$EngineArgs) {
 $log=Join-Path $logs "$Tag-$Label.txt"
 # Wait for the engine itself and use its UTF-8 log. Paths may include spaces.
 $params=@('--headless','--path',$Project,'--log-file',$log)
 # The controller and combat replays advance by one 60 Hz tick per input.
 if($EngineArgs -contains '--script'){ $params+=@('--fixed-fps','60') }
 $params+=$EngineArgs
 $quoted=$params | ForEach-Object { '"'+$_+'"' }
 $job=Start-Process -FilePath $Godot -ArgumentList $quoted -PassThru -WindowStyle Hidden -Wait
 if($job.ExitCode -ne 0 -or !(Test-Path -LiteralPath $log) -or (Select-String -LiteralPath $log -Pattern 'SCRIPT ERROR|ERROR:|SHADER ERROR|crashed with signal' -Quiet)) {
    if(Test-Path -LiteralPath $log){Get-Content -LiteralPath $log -Tail 25}
    throw "Godot $Label failed with exit code $($job.ExitCode)"
 }
 Get-Content -LiteralPath $log -Tail 3
}
Invoke-JianyinEngine 'import' @('--import')
if (!$SkipTests) {
    Invoke-JianyinEngine 'tests' @('--script','res://tests/run.gd','--quit-after','1200')
    if (!(Select-String -LiteralPath "$logs\$Tag-tests.txt" -Pattern 'Failures \[\]' -Quiet)){throw 'Test run incomplete'}
    foreach ($spec in @('bindings','timing','combat_flow','duel','matchups','audio','roofs')) {
        $check = @('--script',"res://tests/$spec.gd",'--quit-after','1200')
        if ($spec -eq 'matchups') { $check += @('--',"$logs\$Tag-matchups.json") }
        Invoke-JianyinEngine $spec $check
        if (!(Select-String -LiteralPath "$logs\$Tag-$spec.txt" -Pattern 'Failures \[\]|Motion errors 0|Scenario errors 0' -Quiet)) {throw "$spec incomplete"}
    }
}
Invoke-JianyinEngine 'export' @('--export-release','Windows Desktop',"$folder\剑隐千山.exe")
$license=Join-Path $folder 'licenses'
New-Item -ItemType Directory -Force -Path $license | Out-Null
Copy-Item -Path "$Project\Godot-*.txt","$Project\assets\fonts\OFL*.txt" -Destination $license
Copy-Item -LiteralPath 'art/audio/VSCO-LICENSE.txt','art/audio/CREDITS.txt' -Destination $license
if(Test-Path 'docs\游戏指南.txt'){Copy-Item -LiteralPath 'docs\游戏指南.txt' -Destination $folder}
Get-FileHash "$folder\*.exe","$folder\*.pck" | Format-Table Hash,Path | Out-String -Width 200
Write-Output "Windows $Tag ready: $folder"
