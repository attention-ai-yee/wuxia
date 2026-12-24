# Reopen the packaged game with a real D3D viewport and no desktop window.
# NullRHI cannot exercise the GPU morph buffer on frame three.
param(
    [Parameter(Mandatory)][string]$Package,
    [Parameter(Mandatory)][string]$Label,
    [ValidateRange(1,80)][int]$Passes=5,
    [switch]$Day,
    [switch]$Silent,
    [switch]$CheckSkinCache
)
$ErrorActionPreference='Stop'
if ($Label -notmatch '^[A-Za-z0-9_-]+$'){throw 'Use a plain test label.'}
$root=(Resolve-Path "$PSScriptRoot/../..").Path
$exe=(Resolve-Path -LiteralPath $Package).Path
$scene=Get-Content -Raw -LiteralPath "$root/unreal/Qingxi/Saved/Jianyin/duel.json"|ConvertFrom-Json
$level=if($Day){$scene.play_map}else{$scene.play_moon}
$dir=New-Item -Path "$root/dist/work/ue5/duel/$Label" -ItemType Directory -Force
$summary=@()
foreach($index in 1..$Passes){
    $log="$($dir.FullName)/open-$index.log"
    $cmd=@($level,'-game','-NoSplash','-NoP4','-NoLiveCoding','-NoMessaging','-NoRestoreOpenAssetTabs','-preferNvidia','-unattended','-windowed','-ForceRes','-ResX=1280','-ResY=720','-RenderOffscreen',"-AbsLog=$log",'-deterministic','-fps=30','-JianTest=Light','-Seconds=2')
    if ($Silent) { $cmd+='-NoSound' } else { $cmd+='-DeterministicAudio' }
    $job=Start-Process -FilePath $exe -ArgumentList $cmd -WorkingDirectory (Split-Path -Parent $exe) -WindowStyle Hidden -PassThru
    if (!$job.WaitForExit(55000)) {throw "Startup timeout PID $($job.Id)"}
    $data=Get-Content -LiteralPath $log -Raw
    $reason=if($data -match 'Assertion failed: Index == 1 .*SkeletalRenderGPUSkin'){'morph-before-first-update'}
            elseif($job.ExitCode -ne 0 -or $data -match 'Fatal error:|Ensure condition failed|Assertion failed:'){'engine-error'}
            elseif($CheckSkinCache -and !$data.Contains('[Sword] SKIN_CACHE hero=1 rival=1')){'skin-cache-disabled'}
            elseif($data.Contains('missing usage flag MorphTargets!')){'missing-face-material'}
            elseif(!$data.Contains('[Sword] READY') -or !$data.Contains('[Sword] FRAME 56 ') -or !$data.Contains('LogExit: Exiting.')){'missing-gameplay'}else{'ok'}
    $summary+=[pscustomobject]@{pass=$index;result=$reason;exit=$job.ExitCode;fallback=$data.Contains('missing usage flag MorphTargets!')}
    "$Label $index $reason"
}
$summary|ConvertTo-Json -AsArray|Set-Content -LiteralPath "$($dir.FullName)/results.json" -Encoding utf8
if(@($summary |Where-Object {$_.result -ne 'ok'}).Count){throw "At least one D3D initialization failed, see $Label/results.json"}
