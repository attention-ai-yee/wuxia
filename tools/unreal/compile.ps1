param(
    [ValidateSet('Editor','Game')][string]$Target='Editor',
    [string]$EngineRoot='G:\UE_5.9'
)
$ErrorActionPreference='Stop'
$project=(Resolve-Path -LiteralPath "$PSScriptRoot/../../unreal/Qingxi/Qingxi.uproject").Path
$targetName=if ($Target -eq 'Editor') {'QingxiEditor'} else {'Qingxi'}
foreach ($key in 'OS','PROCESSOR_ARCHITECTURE','PROCESSOR_IDENTIFIER','PROCESSOR_LEVEL','PROCESSOR_REVISION','NUMBER_OF_PROCESSORS'){
    $original=[Environment]::GetEnvironmentVariable($key,'Machine')
    if ($original -and ![Environment]::GetEnvironmentVariable($key,'Process')){
        [Environment]::SetEnvironmentVariable($key,$original,'Process')
    }
}
& "$EngineRoot\Engine\Build\BatchFiles\Build.bat" $targetName Win64 Development "-Project=$project" -WaitMutex -NoHotReloadFromIDE -NoUBTMakefiles
if ($LASTEXITCODE) { throw "UE C++ build failed ($LASTEXITCODE)" }
