param(
 [string] $Tag = '2.1.1',
 [string] $Godot = 'G:\godot\Godot_v4.7.1-stable_win64_console.exe',
 [string] $Project = '',
 [switch] $SkipTests
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
if (!$Project) { $Project=Join-Path $root 'game' }
if ($Tag -notmatch '^[a-zA-Z0-9._-]+$') {throw 'Bad package tag'}
$folder=Join-Path $root "dist\godot\$Tag-win64"
$logs=Join-Path $root 'dist\work'
New-Item -ItemType Directory -Path $folder,$logs -Force | Out-Null
function Invoke-JianyinEngine([string]$Label,[string[]]$EngineArgs) {
 $log=Join-Path $logs "$Tag-$Label.txt"
 & $Godot --headless --path $Project @EngineArgs *> $log
 if($LASTEXITCODE -ne 0 -or (Select-String -LiteralPath $log -Pattern 'SCRIPT ERROR|ERROR:|SHADER ERROR|crashed with signal' -Quiet)) {
    Get-Content -LiteralPath $log -Tail 25
    throw "Godot $Label failed"
 }
 Get-Content -LiteralPath $log -Tail 3
}
Invoke-JianyinEngine 'import' @('--import')
if (!$SkipTests) {
    Invoke-JianyinEngine 'tests' @('--script','res://tests/run.gd','--quit-after','1200')
    if (!(Select-String -LiteralPath "$logs\$Tag-tests.txt" -Pattern 'Failures \[\]' -Quiet)){throw 'Test run incomplete'}
    foreach ($spec in @('bindings','timing','combat_flow','duel','matchups')) {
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
if(Test-Path 'docs\游戏指南.txt'){Copy-Item -LiteralPath 'docs\游戏指南.txt' -Destination $folder}
Get-FileHash "$folder\*.exe","$folder\*.pck" | Format-Table Hash,Path | Out-String -Width 200
Write-Output "Windows $Tag ready: $folder"
