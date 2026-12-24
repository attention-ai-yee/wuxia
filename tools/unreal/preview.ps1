param(
    [ValidateSet('Build','Show','Explore','Moon','Play','Night','PlayerBuild','Editor','Render','Status','Verify','Links','Benchmark')][string]$Mode='Show',
    [string]$EngineRoot='',
    [switch]$NoWindow
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$project=Join-Path $root 'unreal\Qingxi'
$descriptor=Join-Path $project 'Qingxi.uproject'
$out=Join-Path $project 'Saved\Jianyin'
New-Item -ItemType Directory -Force -Path $out|Out-Null
$record=Join-Path $out 'import.json'
$playerReport=Join-Path $out 'duel.json'

function Find-QingxiEngine {
    $candidates=@()
    # The current Epic launcher commits a .item per installation. Some
    # versions leave a copy of the manifest in Pending after successful setup.
    $complete=@()
    $manifests=Join-Path $env:PROGRAMDATA 'Epic\EpicGamesLauncher\Data\Manifests'
    if (Test-Path -LiteralPath $manifests) {
        foreach($file in Get-ChildItem -LiteralPath $manifests -File -Filter '*.item'){
            try {
                $item=Get-Content -LiteralPath $file.FullName -Raw -Encoding utf8 |ConvertFrom-Json
                if ($item.AppName -eq 'UE_5.9' -and $item.bIsIncompleteInstall -eq $false) {
                    $complete+=[IO.Path]::GetFullPath($item.InstallLocation).TrimEnd('\')
                }
            } catch {continue}
        }
    }
    if ($EngineRoot) { $candidates+= $EngineRoot }
    else {
        $candidates+=$complete
        $inventory=Join-Path $env:PROGRAMDATA 'Epic\UnrealEngineLauncher\LauncherInstalled.dat'
        if (Test-Path -LiteralPath $inventory) {
            $list=(Get-Content -Raw -Encoding utf8 -LiteralPath $inventory|ConvertFrom-Json).InstallationList
            foreach($entry in @($list | Where-Object {$_.AppName -like "UE_5.*"}|Sort-Object -Property AppName -Descending)){
                $candidates+=$entry.InstallLocation
            }
        }
        foreach($parent in @('G:\Epic Games','G:\UnrealEngine','G:\','C:\Program Files\Epic Games')) {
            if(Test-Path -LiteralPath $parent) {
                $candidates+=@(Get-ChildItem -LiteralPath $parent -Directory -Filter 'UE_5.*' | Sort-Object Name -Descending | ForEach-Object {$_.FullName})
            }
        }
    }
    foreach($candidate in $candidates){
        $test=Join-Path $candidate 'Engine\Binaries\Win64\UnrealEditor.exe'
        $pending=Join-Path $candidate '.egstore\Pending'
        if ($complete -notcontains [IO.Path]::GetFullPath($candidate).TrimEnd('\') -and (Test-Path -LiteralPath $pending) -and (Get-ChildItem -LiteralPath $pending -Filter '*.manifest' -File)) {continue}
        if ((Test-Path -LiteralPath $test) -and (Test-Path -LiteralPath (Join-Path $candidate 'Engine\Build\Build.version'))) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    return ''
}

function Read-QingxiReport {
    if(!(Test-Path -LiteralPath $record)){return $null}
    $r=Get-Content -LiteralPath $record -Raw -Encoding utf8 | ConvertFrom-Json
    if(!$r.PSObject.Properties['ready'] -or !$r.ready){return $null}
    if (!$r.PSObject.Properties['moon_map']){return $null}
    foreach ($path in @($r.map,$r.free_map,$r.moon_map)) {
        if ($path -notmatch '^/Game/Qingxi/Scenes/L_[a-zA-Z0-9_]+$'){throw 'Invalid project level'}
        $file=Join-Path $project ('Content/'+$path.Substring(6)+'.umap')
        if(!(Test-Path -LiteralPath $file)){return $null}
    }
    if($r.sequence -notmatch '^/Game/Qingxi/Scenes/LS_[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+$'){throw 'Invalid sequence'}
    $sceneAsset=Join-Path $project ('Content/'+$r.sequence.Substring(6).Split('.')[0]+'.uasset')
    if (!(Test-Path -LiteralPath $sceneAsset)){return $null}
    return $r
}

function Read-QingxiPlayer($r) {
    if (!$r -or !(Test-Path -LiteralPath $playerReport)){return $null}
    $play=Get-Content $playerReport -Raw -Encoding utf8|ConvertFrom-Json
    if ($play.owner_map -ne $r.map){return $null}
    foreach($level in @($play.play_map,$play.play_moon)){
        if ($level -notmatch '^/Game/Qingxi/Scenes/L_Spar(Night)?_[0-9]+$'){throw 'Invalid player map path'}
        if (!(Test-Path -LiteralPath (Join-Path $project ('Content/'+$level.Substring(6)+'.umap')))){return $null}
    }
    return $play
}

function Set-QingxiHotkeys($play) {
    $keys=Join-Path $project 'Config\DefaultInput.ini'
    $text=[IO.File]::ReadAllText($keys)
    $text=[regex]::Replace($text,'(?sm)^; BEGIN Qingxi travel\r?\n.*?^; END Qingxi travel\r?\n?', '')
    $block=@"
; BEGIN Qingxi travel
[/Script/Engine.PlayerInput]
+DebugExecBindings=(Key=V,Command="open $($play.play_map)")
+DebugExecBindings=(Key=B,Command="open $($play.play_moon)")
; END Qingxi travel
"@
    $updated=$text.TrimEnd()+"`n"+$block+"`n"
    if ($updated -ne $text){[IO.File]::WriteAllText($keys,$updated,[System.Text.UTF8Encoding]::new($false))}
}

function Start-QingxiProcess([string]$Binary,[string[]]$Arguments,[bool]$Background,[bool]$WaitForEnd) {
    $Arguments+=@('-NoMessaging')
    $options=@{FilePath=$Binary;ArgumentList=($Arguments|ForEach-Object {'"'+$_+'"'});WorkingDirectory=$project;PassThru=$true}
    if ($Background) { $options.WindowStyle='Hidden' }
    # Some build shells filter the CPU variables used by Epic's helpers.
    # Pass the original machine values to this child only.
    if (!(Test-Path Env:PROCESSOR_ARCHITECTURE) -and (Get-Command Start-Process).Parameters.ContainsKey('Environment')) {
        $options.Environment=@{}
        foreach ($name in 'OS','PROCESSOR_ARCHITECTURE','PROCESSOR_IDENTIFIER','PROCESSOR_LEVEL','PROCESSOR_REVISION','NUMBER_OF_PROCESSORS'){
            $val=[Environment]::GetEnvironmentVariable($name,'Machine')
            if ($val -and ![Environment]::GetEnvironmentVariable($name,'Process')) {
                $options.Environment[$name]=$val
            }
        }
    }
    $job=Start-Process @options
    Write-Host "Qingxi PID $($job.Id)"
    if ($WaitForEnd) {
        $job.WaitForExit()
        if($job.ExitCode -ne 0){throw "Unreal process failed ($($job.ExitCode)). See $out"}
    }
}

$engine=Find-QingxiEngine
$report=Read-QingxiReport
if ($Mode -eq 'Status') {
    Write-Output ([pscustomobject]@{Project=$descriptor;Engine=$engine;NativeMapsReady=($null -ne $report);PlayerReady=($null -ne (Read-QingxiPlayer $report));Report=$record})
    return
}
if (!$engine){throw '没有检测到已安装的 UE5 编辑器。可通过 -EngineRoot 指定包含 Engine 目录的路径。'}
$editor=Join-Path $engine 'Engine\Binaries\Win64\UnrealEditor.exe'
$ver=Get-Content -LiteralPath (Join-Path $engine 'Engine\Build\Build.version') -Raw -Encoding utf8|ConvertFrom-Json
if ($ver.MajorVersion -ne 5){throw 'Requires Unreal Engine 5'}
Write-Host "Using Unreal Engine $($ver.MajorVersion).$($ver.MinorVersion).$($ver.PatchVersion)"
if ($Mode -eq 'Build' -or !$report) {
    $script=Join-Path $project 'Content\Python\build_qingxi.py'
    foreach($rel in @('SourceArt/roundtrip.json','SourceArt/stage.json','SourceArt/edges.json','SourceArt/Animations/A_QingxiDemo.fbx','SourceArt/Audio/QingxiDemo.wav','SourceArt/Audio/sounds.json')){
        if (!(Test-Path -LiteralPath (Join-Path $project $rel))){throw "Missing source data $rel"}
    }
    $log=Join-Path $out 'Build.log'
    $previousStamp=if(Test-Path -LiteralPath $record){(Get-Item -LiteralPath $record).LastWriteTimeUtc}else{[DateTime]::MinValue}
    $arguments=@($descriptor,"-ExecutePythonScript=$script","-AbsLog=$log",'-NoSplash','-RenderOffscreen','-NoP4','-NoSound','-NoLiveCoding','-Unattended','-NoRestoreOpenAssetTabs','-preferNvidia')
    Start-QingxiProcess $editor $arguments $true $true
    $report=Read-QingxiReport
    if(!$report -or (Get-Item -LiteralPath $record).LastWriteTimeUtc -le $previousStamp){throw "Native level generation incomplete. Inspect $log"}
    $maps=Join-Path $project 'Config\DefaultEngine.ini'
    $text=[IO.File]::ReadAllText($maps)
    foreach($key in @('EditorStartupMap','GameDefaultMap')){
        $text=[regex]::Replace($text, "(?m)^$key=/(?:Engine/Maps/Entry|Game/Qingxi/Scenes/L_(?:Qingxi|Spar)_[0-9]+)\r?$","$key=$($report.map)")
    }
    [IO.File]::WriteAllText($maps,$text,[System.Text.UTF8Encoding]::new($false))
    # Map shortcuts for standalone development sessions. Only update
    # this project's generated lines, leaving any user bindings intact.
    $keys=Join-Path $project 'Config\DefaultInput.ini'
    $inputText=if(Test-Path -LiteralPath $keys){[IO.File]::ReadAllText($keys)}else{''}
    $inputText=[regex]::Replace($inputText,'(?sm)^; BEGIN Qingxi preview\r?\n.*?^; END Qingxi preview\r?\n?', '')
    $block=@"
; BEGIN Qingxi preview
[/Script/Engine.PlayerInput]
+DebugExecBindings=(Key=F6,Command="open $($report.map)")
+DebugExecBindings=(Key=F7,Command="open $($report.free_map)")
+DebugExecBindings=(Key=F8,Command="open $($report.moon_map)")
+DebugExecBindings=(Key=P,Command="Pause")
; END Qingxi preview
"@
    [IO.File]::WriteAllText($keys,($inputText.TrimEnd()+"`n"+$block+"`n").TrimStart(),[System.Text.UTF8Encoding]::new($false))
    Write-Output "Created level $($report.map) and $($report.sequence)"
    if ($Mode -eq 'Build'){return}
}
$play=Read-QingxiPlayer $report
if ($Mode -eq 'PlayerBuild' -or (!$play -and $Mode -in 'Play','Night')){
    $script=Join-Path $project 'Content\Python\build_duel.py'
    $log=Join-Path $out 'PlayerBuild.log'
    $previousStamp=if(Test-Path -LiteralPath $playerReport){(Get-Item -LiteralPath $playerReport).LastWriteTimeUtc}else{[DateTime]::MinValue}
    $arguments=@($descriptor,"-ExecutePythonScript=$script","-AbsLog=$log",'-NoSplash','-RenderOffscreen','-preferNvidia','-NoP4','-NoSound','-NoLiveCoding','-Unattended','-NoRestoreOpenAssetTabs')
    Start-QingxiProcess $editor $arguments $true $true
    $play=Read-QingxiPlayer $report
    if(!$play -or (Get-Item -LiteralPath $playerReport).LastWriteTimeUtc -le $previousStamp){throw "Player build failed. Inspect $log"}
}
if($play -and $Mode -in 'Play','Night','Links','PlayerBuild') {Set-QingxiHotkeys $play}
if ($Mode -eq 'PlayerBuild'){
    $file=Join-Path $project 'Config\DefaultEngine.ini'
    $ini=[regex]::Replace([IO.File]::ReadAllText($file),'(?m)^(GameDefaultMap|EditorStartupMap)=.+$',{param($m) $m.Groups[1].Value+'='+$play.play_map})
    [IO.File]::WriteAllText($file,$ini,[System.Text.UTF8Encoding]::new($false))
    $play; return
}
if ($Mode -eq 'Verify'){
    $script=Join-Path $project 'Content\Python\verify_native.py'
    $log=Join-Path $out 'Verify.log'
    $result=Join-Path $out 'verified.json'
    $previousStamp=if(Test-Path -LiteralPath $result){(Get-Item -LiteralPath $result).LastWriteTimeUtc}else{[DateTime]::MinValue}
    $arguments=@($descriptor,"-ExecutePythonScript=$script","-AbsLog=$log",'-NoSplash','-RenderOffscreen','-NoP4','-NoSound','-NoLiveCoding','-Unattended')
    Start-QingxiProcess $editor $arguments $true $true
    if (!(Test-Path -LiteralPath $result) -or (Get-Item -LiteralPath $result).LastWriteTimeUtc -le $previousStamp -or !(Get-Content -Raw -Encoding utf8 -LiteralPath $result | ConvertFrom-Json).passed){throw "Native validation failed: $log"}
    Get-Content -LiteralPath $result -Raw -Encoding utf8
    return
}
if ($Mode -eq 'Links'){
    $shell=New-Object -ComObject WScript.Shell
    $views=@(
        @{Name='青溪演武'; Level=$report.map},
        @{Name='自由看景'; Level=$report.free_map},
        @{Name='月下渡口'; Level=$report.moon_map}
    )
    if ($play){
        $views+=@(@{Name='游历青溪';Level=$play.play_map},@{Name='夜游渡口';Level=$play.play_moon})
    }
    foreach($view in $views){
        $file=Join-Path $root ('剑隐千山 · UE5 · '+$view.Name+'.lnk')
        $shortcut=$shell.CreateShortcut($file)
        $shortcut.TargetPath=$editor
        $shortcut.WorkingDirectory=$project
        $shortcut.Arguments='"'+$descriptor+'" '+$view.Level+' -game -NoMessaging -NoSplash -NoP4 -preferNvidia -windowed -ResX=1600 -ResY=900 -ForceRes -ExecCmds="t.MaxFPS 60"'
        $shortcut.Description='剑隐千山 | '+$view.Name+' | UE '+$ver.MajorVersion+'.'+$ver.MinorVersion
        $shortcut.Save()
        $saved=$shell.CreateShortcut($file)
        if ($saved.TargetPath -ne $editor -or $saved.Arguments -ne $shortcut.Arguments) { throw "Could not validate $file" }
        Write-Output $file
    }
    return
}
$level=switch($Mode){
    'Explore' {$report.free_map}
    'Moon' {$report.moon_map}
    'Play' {$play.play_map}
    'Editor' { if ($play) { $play.play_map } else { $report.map } }
    'Night' {$play.play_moon}
    default {$report.map}
}
$arguments=@($descriptor,$level,'-NoSplash','-NoP4','-preferNvidia',"-AbsLog=$(Join-Path $out ($Mode+'.log'))")
if ($Mode -ne 'Editor'){
    $arguments+=@('-game','-windowed','-ResX=1600','-ResY=900','-ForceRes')
}
if ($Mode -in @('Show','Play','Night','Explore','Moon')){$arguments+='-ExecCmds=t.MaxFPS 60'}
if ($Mode -eq 'Render') {
    if (!$report.PSObject.Properties['render_preset'] -or $report.render_preset -notmatch '^/Game/Qingxi/Scenes/MRQ_[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+$'){throw 'No Movie Render Queue preset'}
    $arguments+=@('-RenderOffscreen','-unattended','-NoSound',"-LevelSequence=$($report.sequence)","-MoviePipelineConfig=$($report.render_preset)")
}
if ($Mode -eq 'Benchmark') {
    $arguments+=@('-unattended','-NoVSync','-csvCaptureFrames=1450','-csvCompression=0','-csvGpuStats','-ExitAfterCsvProfiling')
}
$batch=$Mode -in @('Render','Benchmark')
if (($NoWindow -or $Mode -eq 'Benchmark') -and $Mode -ne 'Render'){$arguments+=@('-RenderOffscreen','-NoSound')}
Start-QingxiProcess $editor $arguments ($NoWindow.IsPresent -or $batch) $batch

