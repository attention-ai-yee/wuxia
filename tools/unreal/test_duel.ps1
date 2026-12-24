$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../..").Path
$work=New-Item -Path "$root/dist/work/ue5/duel/rules" -ItemType Directory -Force
$vs=& "$([Environment]::GetFolderPath('ProgramFilesX86'))/Microsoft Visual Studio/Installer/vswhere.exe" -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (!$vs) {throw 'The x64 Microsoft C++ compiler is missing.'}
$src="$root/unreal/Qingxi/Source/Qingxi"
Push-Location -LiteralPath $work.FullName
try {
    $command=('call "{0}\Common7\Tools\VsDevCmd.bat" -no_logo -arch=amd64 -host_arch=amd64 && cl.exe /nologo /std:c++20 /EHsc /utf-8 /W4 /WX /I"{1}" "{1}\DuelRules.cpp" "{2}\tests\duel\RulesTests.cpp" /Fe:RulesTests.exe' -f $vs,$src,$root)
    & cmd.exe /d /c $command
    if ($LASTEXITCODE) {throw 'Duel tests did not compile.'}
    & "$work/RulesTests.exe"
    if ($LASTEXITCODE) {throw "Duel tests failed ($LASTEXITCODE)."}
} finally { Pop-Location }
