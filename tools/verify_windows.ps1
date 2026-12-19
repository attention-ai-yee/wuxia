param(
 [string] $ApplicationPath='',
 [string] $SnapshotPath='',
 [switch] $Ink,
 [string[]] $Cases=@('route','read','field','world','cycles','menus','spar','combat-film','steps','shortcuts','roof','roof-read','roof-film','soundcheck','switch-check','new-game')
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$prefix=if($Ink){'ink-'}else{''}
if(!$ApplicationPath){$ApplicationPath=(Get-Content -LiteralPath "dist/work/${prefix}archive_path.txt" -Raw -Encoding utf8).Trim()}
if(!(Test-Path -LiteralPath $ApplicationPath)){throw '请先执行 tools/distribute.py build'}
$app=Get-Item -LiteralPath $ApplicationPath
$manifest=Get-Content -LiteralPath "docs/evidence/${prefix}release.json" -Raw -Encoding utf8 | ConvertFrom-Json
foreach($file in $manifest.files.PSObject.Properties){
 $check=Get-FileHash -LiteralPath (Join-Path $app.DirectoryName $file.Name)
 if($check.Hash -ne $file.Value){throw "校验失败 $($file.Name)"}
}
$target=if($SnapshotPath){$SnapshotPath}elseif($Ink){Join-Path $root 'dist/work/ink-check'}else{Join-Path $root 'tests/visual'}
New-Item -ItemType Directory -Force -Path $target | Out-Null
foreach($name in $Cases){
 if($name -notin @('route','read','field','world','cycles','menus','spar','combat-film','steps','shortcuts','performance','roof','roof-read','roof-film','soundcheck','switch-check','new-game')){throw '未知测试组'}
 $log=Join-Path $root "docs/evidence/${prefix}native-$name.txt"
 $more="--$name"
 if($Ink){$more+=' --ink-profile'}
 $runlen=6500
 $res='1440x810'
 $wait=148000
 if($name -eq 'performance'){
   $runlen=400000
   $res='1920x1080'
   $wait=300000
 }
 $switches="--position -3000,0 --resolution $res --log-file `"$log`" --quit-after $runlen"
 if($name -eq 'performance'){$switches+=' --disable-vsync'}
 if($name -in @('combat-film','steps','shortcuts','roof','roof-read','roof-film','soundcheck','switch-check','new-game')){$switches+=' --fixed-fps 60 --disable-vsync'}
 $switches+=" -- --qa `"$target`" $more"
 $test=Start-Process -FilePath $app.FullName -ArgumentList $switches -WorkingDirectory $app.DirectoryName -PassThru -WindowStyle Hidden
 if(!$test.WaitForExit($wait)){throw "测试超时 $name ，进程 $($test.Id)"}
 if($test.ExitCode -ne 0 -or !(Test-Path $log)){throw "测试进程异常 $name"}
 if((Select-String -Path $log -Pattern 'ERROR|^QA .*: false|crashed with signal' -Quiet) -or !(Select-String -Path $log -Pattern 'QA FINISHED: \[\]' -Quiet)){
    Get-Content $log -Last 20
    throw "验收失败 $name"
 }
 $checks=@(Select-String -Path $log -Pattern '^QA .*: true$').Count
 Write-Output "$name  $checks checks passed"
}
