# watchdog.ps1 - HostScanWeb 킵얼라이브: server.js가 죽으면 자동 재기동
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $dir

# node 실행 파일 경로 (PATH 우선, 없으면 기본 설치 경로)
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }

$logDir = Join-Path $dir 'logs'
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Force $logDir | Out-Null }
$log = Join-Path $logDir 'watchdog.log'

function Log($m) {
  $line = '{0}  {1}' -f ([DateTime]::Now.ToString('yyyy-MM-dd HH:mm:ss')), $m
  Add-Content -Path $log -Value $line -Encoding UTF8
}

Log '=== watchdog 시작 ==='
$fail = 0

while ($true) {
  $start = [DateTime]::Now
  Log 'server.js 기동'
  try {
    $p = Start-Process -FilePath $node -ArgumentList 'server.js' `
           -WorkingDirectory $dir -WindowStyle Hidden -PassThru
    $p.WaitForExit()
    $code = $p.ExitCode
  } catch {
    $code = -1
    Log ('기동 실패: ' + $_.Exception.Message)
  }
  $dur = ([DateTime]::Now - $start).TotalSeconds
  Log ('server.js 종료 (exit={0}, 실행 {1}s)' -f $code, [math]::Round($dur))

  # 10초 안에 죽으면 연속 실패로 간주 → 백오프 (최대 60초)
  if ($dur -lt 10) { $fail++ } else { $fail = 0 }
  $delay = [math]::Min(60, 3 * [math]::Max(1, $fail))
  Log ('{0}초 후 재시작 (연속 조기종료 {1}회)' -f $delay, $fail)
  Start-Sleep -Seconds $delay
}
