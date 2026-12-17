param(
    [string]$Previous='dist\godot\2.0.0-win64\剑隐千山.exe',
    [string]$Current='',
    [switch]$Ink
)
# Both executables receive --qa. No personal save is opened or copied.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$prefix=if($Ink){'ink-'}else{''}
if($Ink -and !$PSBoundParameters.ContainsKey('Previous')){$Previous='dist\ink-study\Windows\剑隐千山·水墨试色.exe'}
if(!$Current) { $Current=(Get-Content -LiteralPath "dist/work/${prefix}archive_path.txt" -Raw -Encoding utf8).Trim() }
$shots=Join-Path $root "dist\work\${prefix}upgrade"
New-Item -Path $shots -ItemType Directory -Force | Out-Null
function Invoke-JianyinUpgradeCase([string] $Path,[string] $TestName,[string] $AssertText) {
    $file=Get-Item -LiteralPath $Path
    $log=Join-Path $root "docs\evidence\${prefix}upgrade-$TestName.txt"
    $options="--position -3000,0 --resolution 1440x810 --log-file ""$log"" --quit-after 6500 -- --qa ""$shots"" --$TestName"
    $job=Start-Process -FilePath $file.FullName -ArgumentList $options -WorkingDirectory $file.DirectoryName -WindowStyle Hidden -PassThru
    if(!$job.WaitForExit(125000)){throw "Timeout on $TestName"}
    $lines=Get-Content -LiteralPath $log -Raw -Encoding utf8
    if($job.ExitCode -ne 0 -or $lines -match '(?m)ERROR|^QA .*: false' -or !$lines.Contains('QA FINISHED: []') -or !$lines.Contains($AssertText)) {
        Write-Output $lines
        throw "Failed on $TestName"
    }
    Write-Output "$TestName passed"
}
Invoke-JianyinUpgradeCase $Previous 'route' 'QA save location: true'
Invoke-JianyinUpgradeCase $Current 'read' 'QA reload cultivation: true'
Write-Output 'Verified prior-release QA save in the extracted build.'
