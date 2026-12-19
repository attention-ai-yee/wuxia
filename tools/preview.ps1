param(
    [ValidateSet('hero','duel','journey','flying','ink','lift')][string]$Shot = 'hero',
    [string]$Tag = '2.3.0',
    [string]$Godot = 'G:\godot\Godot_v4.7.1-stable_win64_console.exe',
    [int]$Fps = 60
)
# Capture rendered frames and the game's own audio with reproducible inputs.
# Write the new MP4 only after checking the native log and both streams.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if($Tag -notmatch '^[a-zA-Z0-9._-]+$' -or $Fps -notin @(30,60)) {throw 'Bad parameters'}
$prefix = @{hero='shen-xingzhou';duel='sword';journey='qingxi-journey';flying='flying';ink='qingxi-ink';lift='qinggong'}[$Shot]
$mode = @{hero='hero-film';duel='combat-film';journey='film';flying='roof-film';ink='ink-film';lift='lift-film'}[$Shot]
$name = "$prefix-$Tag"
$work = Join-Path $PWD 'dist\work'
$folder = Join-Path $work "captures-$name"
$out = Join-Path $PWD 'dist\godot'
$logs = Join-Path $PWD 'docs\evidence'
New-Item -ItemType Directory -Path $work,$folder,$out,$logs -Force | Out-Null
$movie = Join-Path $work "$name.avi"
$temp = Join-Path $work "$name.mp4"
$log = Join-Path $logs "$name.txt"
$frames = $Fps * 64
$game = Join-Path $PWD 'game'
$opts = "--path `"$game`" --position -3000,0 --resolution 1440x810 --disable-vsync --fixed-fps $Fps --quit-after $frames --write-movie `"$movie`" --log-file `"$log`" -- --qa `"$folder`" --$mode"
if ($Shot -in @('duel','ink','flying','lift')) { $opts += ' --ink-colour' }
$job=Start-Process -FilePath $Godot -ArgumentList $opts -WindowStyle Hidden -PassThru
if (!$job.WaitForExit(350000)) {throw "Capture did not finish. PID $($job.Id)"}
$report = Get-Content -LiteralPath $log -Raw -Encoding utf8
if($job.ExitCode -ne 0 -or !$report.Contains('QA FINISHED: []') -or $report -match '(?m)ERROR|^QA .*: false|crashed with signal'){
    Get-Content -LiteralPath $log -Last 22
    throw 'Replay failed'
}
& ffmpeg -nostats -loglevel error -y -i $movie -pix_fmt yuv420p -c:v libx264 -crf 17 -preset fast -c:a aac -b:a 160k -movflags +faststart $temp
if($LASTEXITCODE -ne 0){throw 'Encoding failed'}
$meta = (& ffprobe -v error -show_entries stream=codec_name,width,height,duration,avg_frame_rate -of json $temp | ConvertFrom-Json).streams
if($LASTEXITCODE -ne 0 -or 'h264' -notin $meta.codec_name -or 'aac' -notin $meta.codec_name -or [double]$meta[0].duration -lt 5.0) { throw 'Invalid preview' }
$dest = Join-Path $out "$name.mp4"
Copy-Item -LiteralPath $temp -Destination $dest
Get-FileHash -LiteralPath $dest | Format-List Hash,Path
$meta | Format-Table -AutoSize
