param(
    [Parameter(Mandatory)][string]$Executable,
    [string]$DesktopDirectory = [Environment]::GetFolderPath('DesktopDirectory')
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$game = Get-Item -LiteralPath $Executable
if ($game.Extension -ne '.exe' -or !(Test-Path -LiteralPath (Join-Path $game.DirectoryName 'resources\app.asar') -PathType Leaf)) {
    throw '游戏文件不完整，保留原快捷方式。'
}
$desktop = (Get-Item -LiteralPath $DesktopDirectory).FullName
$packages = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\dist\desktop')) + '\'
$shell = New-Object -ComObject WScript.Shell

# 同名入口若指向其他项目，另用带 2.5D 的名称，不覆盖对方。
foreach ($name in @($game.BaseName, ($game.BaseName + ' 2.5D'))) {
    $path = Join-Path $desktop ($name + '.lnk')
    $link = $shell.CreateShortcut($path)
    if (Test-Path -LiteralPath $path) {
        $old = $link.TargetPath
        if (!$old -or !($old.StartsWith($packages, [StringComparison]::OrdinalIgnoreCase)) -or
            [IO.Path]::GetFileName($old) -ne $game.Name) { continue }
    }
    $link.TargetPath = $game.FullName
    $link.WorkingDirectory = $game.DirectoryName
    $link.Arguments = '--second-display'
    $link.IconLocation = $game.FullName + ',0'
    $link.Description = $game.BaseName + ' ' + $game.VersionInfo.ProductVersion
    $link.Save()

    $saved = $shell.CreateShortcut($path)
    if ($saved.TargetPath -ne $game.FullName -or $saved.WorkingDirectory -ne $game.DirectoryName -or
        $saved.Arguments -ne $link.Arguments) { throw '无法核实桌面快捷方式。' }
    Write-Output "已更新桌面快捷方式 $path"
    return
}
throw '桌面同名快捷方式都属于其他项目，未覆盖。'
