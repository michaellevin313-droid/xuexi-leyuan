# 学习乐园 一键卸载脚本：删除安装文件夹和桌面快捷方式。
$ErrorActionPreference = 'Stop'
$AppName = '学习乐园'

try {
    Add-Type -AssemblyName System.Windows.Forms
    $ans = [System.Windows.Forms.MessageBox]::Show("确定要卸载「学习乐园」吗？`n`n会删除程序文件和桌面图标。", $AppName, 'YesNo', 'Question')
    if ($ans -ne 'Yes') { exit 0 }
} catch {
    $r = Read-Host '确定要卸载「学习乐园」吗？输入 Y 后按回车确认'
    if ($r -ne 'Y' -and $r -ne 'y') { exit 0 }
}

try {
    $dest    = Join-Path $env:LOCALAPPDATA 'XuexiLeyuan'
    $lnkPath = Join-Path ([Environment]::GetFolderPath('Desktop')) ($AppName + '.lnk')
    if (Test-Path -LiteralPath $lnkPath) { Remove-Item -LiteralPath $lnkPath -Force }
    if (Test-Path -LiteralPath $dest)    { Remove-Item -LiteralPath $dest -Recurse -Force }
    $msg = "已卸载「学习乐园」。`n`n（如果以后重新安装，浏览器里保存的星星和进度一般还在。）"
    try { [void][System.Windows.Forms.MessageBox]::Show($msg, $AppName, 'OK', 'Information') } catch { Write-Host $msg }
    exit 0
}
catch {
    $msg = "卸载没有完成：`n" + $_.Exception.Message + "`n`n请先关掉正在运行的游戏页面，再试一次。"
    try { [void][System.Windows.Forms.MessageBox]::Show($msg, $AppName, 'OK', 'Warning') } catch { Write-Host $msg }
    exit 1
}
