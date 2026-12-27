# 学习乐园 一键安装脚本
# 只做三件事：把游戏复制到 当前用户\AppData\Local\XuexiLeyuan，在桌面放一个「学习乐园」快捷方式，然后打开游戏。
# 不改系统设置，不写系统目录，不联网。
$ErrorActionPreference = 'Stop'
$AppName = '学习乐园'
if (-not $PSScriptRoot) { $PSScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition }

function Show-Box($text, $icon) {
    try {
        Add-Type -AssemblyName System.Windows.Forms
        [void][System.Windows.Forms.MessageBox]::Show($text, $AppName, 'OK', $icon)
    } catch {
        Write-Host $text
    }
}

try {
    $src  = Join-Path (Split-Path -Parent $PSScriptRoot) 'game'
    $dest = Join-Path $env:LOCALAPPDATA 'XuexiLeyuan'

    if (-not (Test-Path -LiteralPath (Join-Path $src 'index.html'))) {
        throw "没找到游戏文件（game 文件夹）。请把整个「学习乐园」文件夹完整解压后，再双击「安装.bat」。"
    }

    Write-Host "正在安装 $AppName ..."
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    Get-ChildItem -LiteralPath $src | Copy-Item -Destination $dest -Recurse -Force

    $index = Join-Path $dest 'index.html'
    $prior = Join-Path $dest 'term.html'
    if (Test-Path -LiteralPath $prior) {
        Copy-Item -LiteralPath $index -Destination $prior -Force
        $index = $prior
    }
    $desktop = [Environment]::GetFolderPath('Desktop')
    $lnkPath = Join-Path $desktop ($AppName + '.lnk')

    $shell = New-Object -ComObject WScript.Shell
    $tempLink = Join-Path $dest ('XXLY-' + [guid]::NewGuid().ToString('N') + '.lnk')
    $lnk = $shell.CreateShortcut($tempLink)
    $lnk.TargetPath = $index
    $lnk.WorkingDirectory = $dest
    $lnk.IconLocation = (Join-Path $dest 'icon.ico') + ',0'
    $lnk.Description = '学习乐园 · 云岛大冒险'
    $lnk.Save()
    Copy-Item -LiteralPath $tempLink -Destination $lnkPath -Force
    Remove-Item -LiteralPath $tempLink

    Write-Host "安装完成！"
    Show-Box ("安装完成！`n`n桌面上已经有「学习乐园」图标，双击就能玩。`n`n点「确定」后马上打开游戏。") 'Information'
    Start-Process -FilePath $index
    exit 0
}
catch {
    Show-Box ("安装没有完成：`n" + $_.Exception.Message) 'Warning'
    exit 1
}
