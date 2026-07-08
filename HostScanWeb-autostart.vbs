' HostScanWeb 자동 시작 - 로그온 시 워치독(watchdog.ps1)을 콘솔 창 없이 실행
' 이 파일을 시작프로그램(shell:startup) 폴더에 복사하면 부팅/로그온 시 자동 실행된다.
' 워치독이 server.js를 기동하고, 죽으면 자동 재기동한다.
CreateObject("WScript.Shell").Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""E:\AIWork\UTIL\HostScanWeb\watchdog.ps1""", 0, False
