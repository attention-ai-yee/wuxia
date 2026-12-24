# Cook the verified scene set in isolation from the editable project.
param(
    [string]$EngineRoot='G:\UE_5.9',
    [string]$Pass='Preview'
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if ($Pass -notmatch '^[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)*$'){throw 'Expected a simple build label.'}
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$archive=Join-Path $root 'dist/unreal/Qingxi-Native.zip'
$checksum=(Get-Content -LiteralPath ([io.path]::ChangeExtension($archive,'.sha256')) -Raw).Split(' ')[0]
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $checksum){throw "Archive digest mismatch"}
$destination=Join-Path $root ('dist/unreal/Win64-'+$Pass)
$work=Join-Path $root ('dist/work/ue5/cook-'+$Pass)
if ((Test-Path $work) -or (Test-Path $destination)){throw 'Choose a new build label for a clean cook.'}
$proj=Join-Path $work 'Qingxi'
$descriptor=Join-Path $proj 'Qingxi.uproject'
$uat=Join-Path $EngineRoot 'Engine/Build/BatchFiles/RunUAT.bat'
if (!(Test-Path -LiteralPath $uat)){throw "Unreal AutomationTool is missing."}
New-Item -ItemType Directory -Path $proj -Force|Out-Null
$zip=[IO.Compression.ZipFile]::OpenRead($archive)
try {
    foreach($entry in $zip.Entries){
        if (!$entry.FullName.StartsWith('unreal/Qingxi/')){continue}
        $name=$entry.FullName.Substring('unreal/Qingxi/'.Length)
        if($name -notmatch '^(Qingxi\.uproject|Config/Default(?:Game|Engine|Input|GameUserSettings)\.ini|Content/Type/(?:brush|noto)\.ttf|Source/(?:Qingxi/)?[a-zA-Z0-9_]+(?:\.(?:Build|Target))?\.(?:cs|cpp|h)|Content/Qingxi/[A-Za-z0-9_/]+\.(?:uasset|umap|uexp|ubulk)|Saved/Jianyin/(?:import|duel)\.json)$'){continue}
        if($name -match '/MRQ_[A-Za-z0-9_]+\.uasset$'){continue}
        $target=Join-Path $proj $name
        New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force|Out-Null
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$target)
    }
} finally {$zip.Dispose()}
# The editor's render-queue plugin adds editor-only preview widgets to the
# cook when present. The finished levels depend only on runtime Sequencer.
$spec=Get-Content -LiteralPath $descriptor -Raw -Encoding utf8|ConvertFrom-Json
# Only the C++ runtime and the procedural trail plugin are needed in the cook.
$spec.Plugins=@($spec.Plugins | Where-Object {$_.Name -in 'ProceduralMeshComponent','AndroidFileServer'})
if (!(Test-Path -LiteralPath "$proj/Source/Qingxi/Qingxi.Build.cs")){throw 'Missing native code in archive'}
[IO.File]::WriteAllText($descriptor,($spec |ConvertTo-Json -Depth 5),[System.Text.UTF8Encoding]::new($false))
$scene=Get-Content "$proj/Saved/Jianyin/import.json" -Encoding utf8 -Raw|ConvertFrom-Json
$player=Get-Content "$proj/Saved/Jianyin/duel.json" -Encoding utf8 -Raw|ConvertFrom-Json
$maps=@($player.play_map,$player.play_moon,$scene.map,$scene.free_map,$scene.moon_map)
foreach($path in $maps){
    if($path -notmatch '^/Game/Qingxi/Scenes/L_[A-Za-z0-9_]+$'){throw "Unexpected map name."}
    if(!(Test-Path -LiteralPath (Join-Path $proj ('Content/'+$path.Substring(6)+'.umap')))){throw "Level is missing."}
}
$ini=Join-Path $proj 'Config/DefaultEngine.ini'
$settings=[IO.File]::ReadAllText($ini)
$settings=[regex]::Replace($settings,'(?m)^GameDefaultMap=.+$',"GameDefaultMap=$($player.play_map)")
$settings=[regex]::Replace($settings,'(?m)^EditorStartupMap=.+$',"EditorStartupMap=/Engine/Maps/Entry")
$settings+="`n[/Script/AndroidFileServerEditor.AndroidFileServerRuntimeSettings]`nbEnablePlugin=False`nbAllowNetworkConnection=False`nbIncludeInShipping=False`n"
[IO.File]::WriteAllText($ini,$settings,[System.Text.UTF8Encoding]::new($false))
$log=Join-Path $work 'RunUAT.log'
foreach ($key in 'OS','PROCESSOR_ARCHITECTURE','PROCESSOR_IDENTIFIER','PROCESSOR_LEVEL','PROCESSOR_REVISION','NUMBER_OF_PROCESSORS'){
    $original=[Environment]::GetEnvironmentVariable($key,'Machine')
    if ($original -and ![Environment]::GetEnvironmentVariable($key,'Process')){
        [Environment]::SetEnvironmentVariable($key,$original,'Process')
    }
}
& "$EngineRoot/Engine/Build/BatchFiles/Build.bat" QingxiEditor Win64 Development "-Project=$descriptor" -WaitMutex -NoHotReloadFromIDE *> "$work/Editor.log"
if ($LASTEXITCODE) { Get-Content "$work/Editor.log" -Tail 20; throw "Editor module failed." }
$argsUat=@('-NoCompileUAT',"-ScriptsForProject=$descriptor",'BuildCookRun',
    "-project=$descriptor",'-installed','-nop4','-nocompile','-nocompileeditor','-skipbuildeditor',
    '-build','-platform=Win64','-clientconfig=Development','-unrealexe=UnrealEditor-Cmd.exe',
    '-cook',("-map="+($maps -join '+')),'-stage','-pak','-iostore','-archive',
    "-archivedirectory=$destination",'-utf8output','-unattended','-NoDebugInfo')
& $uat @argsUat *> $log
$code=$LASTEXITCODE
Get-Content $log -Tail 18
if($code -ne 0){throw "BuildCookRun exited with $code. Inspect $log"}
$exe=@("$destination/Qingxi.exe","$destination/Windows/Qingxi.exe")|Where-Object {Test-Path -LiteralPath $_}|Select-Object -First 1
if (!$exe){throw 'Missing game bootstrap executable.'}
$app=Split-Path -Parent $exe
if (!(Test-Path -LiteralPath "$app/Qingxi/Binaries/Win64/Qingxi.exe") -or !(Test-Path -LiteralPath "$app/Qingxi/Content/Paks/Qingxi-Windows.utoc")){throw 'Runtime or data container is missing.'}
Copy-Item -LiteralPath (Join-Path $root 'unreal/Qingxi/试玩说明.txt') -Destination $app
$credits=New-Item -Path (Join-Path $app 'Credits') -ItemType Directory -Force
foreach($f in 'CREDITS.txt','VSCO-LICENSE.txt'){
    Copy-Item -LiteralPath (Join-Path $root "unreal/Qingxi/SourceArt/Audio/$f") -Destination $credits.FullName
}
Copy-Item -LiteralPath (Join-Path $root 'game/assets/fonts/OFL-MaShanZheng.txt') -Destination $credits.FullName
Copy-Item -LiteralPath (Join-Path $root 'game/assets/fonts/OFL-NotoSansSC.txt') -Destination $credits.FullName
Write-Output $exe
