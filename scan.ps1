# scan.ps1 - 로컬 리스닝 TCP 포트 + 프로세스 정보를 JSON으로 출력
# 출력: [{ port, pid, name, cmd, addresses[] }, ...]
$ErrorActionPreference = 'SilentlyContinue'
$OutputEncoding = [System.Text.Encoding]::UTF8

# 1) 리스닝 상태 TCP 연결 수집
$conns = Get-NetTCPConnection -State Listen

# 2) PID -> {Name, CommandLine} 매핑 (한 번만 CIM 조회)
$procMap = @{}
foreach ($p in Get-CimInstance Win32_Process) {
    if (-not $procMap.ContainsKey([int]$p.ProcessId)) {
        $procMap[[int]$p.ProcessId] = @{
            Name = $p.Name
            Cmd  = $p.CommandLine
        }
    }
}

# 3) 포트별로 그룹화 (IPv4/IPv6 중복 제거)
$byPort = @{}
foreach ($c in $conns) {
    $port = [int]$c.LocalPort
    $procId = [int]$c.OwningProcess
    if (-not $byPort.ContainsKey($port)) {
        $info = $procMap[$procId]
        $name = if ($info) { $info.Name } else { "PID $procId" }
        $cmd  = if ($info) { $info.Cmd } else { $null }
        $byPort[$port] = [ordered]@{
            port      = $port
            pid       = $procId
            name      = $name
            cmd       = $cmd
            addresses = New-Object System.Collections.ArrayList
        }
    }
    [void]$byPort[$port].addresses.Add($c.LocalAddress)
}

# 4) 배열로 변환 후 JSON 출력
$result = @($byPort.Values | Sort-Object port)
if ($result.Count -eq 0) {
    Write-Output "[]"
} else {
    ConvertTo-Json -InputObject $result -Depth 5 -Compress
}
