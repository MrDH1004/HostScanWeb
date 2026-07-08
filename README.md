# HostScanWeb

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A514-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/platform-Windows-0078D6?logo=windows)](#요구사항)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](#기술-스택)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

내 PC에 떠 있는 **localhost 리스닝 포트를 전부 스캔**하고, 그중 **웹 호스트(웹뷰)를 카드 형식**으로 보여주는 로컬 개발자 대시보드입니다. 포트 번호를 매번 외우거나 `netstat`을 뒤질 필요 없이, 브라우저에서 지금 떠 있는 dev 서버·API·시스템 포트를 한눈에 확인하고 바로 접속하거나 종료할 수 있습니다.

**외부 패키지 의존성 0** — Node.js 내장 모듈만 사용하며, `127.0.0.1`에만 바인딩되어 외부에 노출되지 않습니다.

## 목차

- [주요 기능](#주요-기능)
- [빠른 시작](#빠른-시작)
- [요구사항](#요구사항)
- [사용법](#사용법)
- [설정](#설정)
- [부팅 시 자동 실행 + 워치독](#부팅-시-자동-실행--워치독)
- [동작 방식 / 아키텍처](#동작-방식--아키텍처)
- [파일 구성](#파일-구성)
- [보안 참고사항](#보안-참고사항)
- [문제 해결](#문제-해결)
- [기여](#기여)
- [라이선스](#라이선스)

## 주요 기능

- **전체 리스닝 포트 스캔** — TCP 리스닝 포트, 소유 프로세스(PID·이름·실행 커맨드라인)를 PowerShell로 수집
- **웹 호스트 자동 판별** — 각 포트에 HTTP 프로빙을 보내 실제 웹앱(HTML)인지, API인지, 시스템 포트인지 자동 분류
- **카드형 UI** — 포트, 페이지 제목, 프로세스 정보, 실행 커맨드라인을 카드로 표시하고 클릭 한 번으로 접속
- **분류 필터** — 전체 / 웹뷰 / API / 기타 TCP 칩으로 즉시 필터링
- **자동 새로고침(선택)** — 7초 주기 토글, 새 dev 서버를 띄우면 자동으로 목록에 표시
- **프로세스 강제 종료** — 카드에서 바로 `✕ 종료` (`taskkill /F /T`), 시스템 프로세스(PID 4)·자기 자신은 보호
- **부팅 시 자동 실행 + 워치독** — 관리자 권한 없이 로그온마다 자동 기동, 서버가 죽으면 자동 재기동(크래시 루프 백오프 포함)

## 빠른 시작

```bash
git clone <이 저장소 URL>
cd HostScanWeb
node server.js
```

또는 `start.bat`을 더블클릭하면 서버 실행 후 브라우저가 자동으로 열립니다.

브라우저에서 <http://localhost:6326> 으로 접속합니다.

## 요구사항

| 항목 | 버전 / 비고 |
|---|---|
| OS | Windows 10/11 (PowerShell 기반 스캔이므로 Windows 전용) |
| Node.js | 14 이상 권장 (내장 모듈만 사용, 외부 패키지 설치 불필요) |
| PowerShell | Windows 기본 내장 (Windows PowerShell 5.1 기준 동작 확인) |
| 권한 | 관리자 권한 불필요 |

`package.json`이 없으므로 `npm install` 과정이 필요 없습니다.

## 사용법

1. `node server.js` 또는 `start.bat` 실행
2. <http://localhost:6326> 접속 (기본값)
3. 상단 칩(`전체 / 웹뷰 / API / 기타 TCP`)으로 원하는 분류만 필터링
4. 카드 클릭 또는 `열기 ↗`로 해당 포트 바로 접속
5. 필요 시 카드의 `✕ 종료` 버튼으로 해당 포트를 점유한 프로세스를 강제 종료 (확인 창 후 실행)
6. 새 서버를 계속 띄우며 확인하려면 상단 **자동 새로고침** 체크박스 활성화(기본 OFF), 또는 **새로고침** 버튼으로 수동 갱신

### 포트 분류 기준

- 🟢 **웹뷰(webview)** — `127.0.0.1:PORT`에 GET 요청 시 `200 OK` + HTML 응답. 카드에 페이지 `<title>` 표시
- 🟡 **API(api)** — HTTP 응답은 있으나 HTML이 아니거나(JSON 등), 4xx/5xx 에러 응답
- ⚫ **시스템(system)** — System 프로세스(PID 4) 소유 포트, 또는 `Microsoft-HTTPAPI` 커널 스택의 오류 페이지
- ⚪ **기타 TCP(tcp)** — HTTP 요청에 응답하지 않는 포트 (DB, 순수 TCP 서비스 등)

## 설정

| 환경변수 | 기본값 | 설명 |
|---|---|---|
| `HOSTSCAN_PORT` | `6326` | 대시보드 자체가 리스닝할 포트 |

```bash
set HOSTSCAN_PORT=9000 && node server.js
```

프로빙 타임아웃(1.5초)·동시성(24)은 `server.js` 상단의 `PROBE_TIMEOUT` / `PROBE_CONCURRENCY` 상수로 조정할 수 있습니다.

## 부팅 시 자동 실행 + 워치독

로그온할 때마다 서버를 자동으로 띄우고, 서버가 죽으면 워치독이 자동으로 되살립니다. **관리자 권한이 필요 없습니다** (Windows 시작프로그램 폴더 방식, `schtasks`/작업 스케줄러 미사용).

**설치**: `install-autostart.bat` 더블클릭
- 시작프로그램 폴더에 자동시작 런처(`HostScanWeb-autostart.vbs`) 등록
- 지금 바로 워치독 시작

**제거**: `uninstall-autostart.bat` 더블클릭 (등록 해제 + 실행 중 프로세스 종료)

**동작 방식**
- `watchdog.ps1` — `server.js`를 숨김 실행하고, 프로세스 종료를 감지하면 즉시 재기동. 10초 안에 반복 종료되면 지수 백오프(최대 60초)로 크래시 루프를 방지
- `run-hidden.vbs` — 콘솔 창 없이 워치독을 실행하는 런처
- `stop.ps1` — 워치독과 서버 프로세스를 안전하게 종료
- 로그: `logs\watchdog.log` (기동/종료/재시작 이력, UTF-8)

> 자동시작이 켜져 있으면 서버는 이미 워치독이 관리하므로, 별도로 `start.bat`을 실행할 필요가 없습니다.

## 동작 방식 / 아키텍처

```
브라우저 (public/index.html)
    │  GET /api/scan
    ▼
server.js (Node http 서버, 127.0.0.1:6326)
    │  1) execFile powershell → scan.ps1
    │     Get-NetTCPConnection -State Listen + Get-CimInstance Win32_Process
    │     → [{ port, pid, name, cmd, addresses[] }, ...] JSON
    │  2) 포트별 HTTP 프로빙 (동시 24, 1.5s 타임아웃)
    │     127.0.0.1:PORT GET / → status, content-type, <title>, Server 헤더
    │  3) 분류: webview / api / system / tcp
    ▼
JSON 응답 → 카드 렌더링 (필터·자동새로고침·종료 버튼)
```

- `GET /api/scan` — 스캔 + 프로빙 + 분류 결과를 JSON으로 반환
- `POST /api/kill` — `{ pid }`를 받아 `taskkill /PID <pid> /F /T` 실행 (PID 4, 서버 자신은 차단)
- 그 외 경로 — `public/index.html` 서빙 (요청마다 파일을 새로 읽으므로 HTML 수정 시 서버 재시작 불필요)

## 파일 구성

| 파일 | 역할 |
|---|---|
| `server.js` | 포트 스캔·HTTP 프로빙·분류·정적 서빙을 담당하는 Node HTTP 서버 |
| `scan.ps1` | 리스닝 포트/프로세스 정보를 JSON으로 수집하는 PowerShell 스크립트 |
| `public/index.html` | 카드 대시보드 UI (단일 HTML, CSS/JS 인라인) |
| `start.bat` | 수동 실행 스크립트 (브라우저 자동 오픈) |
| `install-autostart.bat` / `uninstall-autostart.bat` | 자동시작 등록/해제 |
| `HostScanWeb-autostart.vbs` / `run-hidden.vbs` | 시작프로그램용 숨김 실행 런처 |
| `watchdog.ps1` / `stop.ps1` | 서버 킵얼라이브 워치독 / 종료 스크립트 |
| `DESIGN.md` | UI 디자인 시스템 정의 (Google Labs 포맷) |

## 보안 참고사항

- 서버는 `127.0.0.1`에만 바인딩되어 로컬 PC 밖에서는 접근할 수 없습니다.
- `/api/kill`은 로컬에서만 접근 가능하지만, **동일 PC의 임의 프로세스를 강제 종료**할 수 있는 강력한 기능입니다. 신뢰할 수 없는 사용자가 로그인 가능한 공용 PC에서는 사용을 권장하지 않습니다.
- 프로세스 커맨드라인(`cmd`)에는 실행 인자에 포함된 민감 정보(토큰, 경로 등)가 그대로 노출될 수 있습니다. 화면 공유·스크린샷 시 주의하세요.

## 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| 스캔 결과가 비어 있음 | PowerShell 실행 정책 문제일 수 있음. `server.js`는 `-ExecutionPolicy Bypass`로 우회 실행하므로 별도 설정 불필요. PowerShell 자체가 차단된 환경(그룹 정책)인지 확인 |
| 특정 포트가 웹뷰로 안 잡힘 | 1.5초 프로빙 타임아웃 내에 응답하지 못했거나, HTML이 아닌 응답(API)일 수 있음. `PROBE_TIMEOUT` 값을 늘려서 재시도 |
| 대시보드 포트(6326) 충돌 | `HOSTSCAN_PORT` 환경변수로 다른 포트 지정 |
| 자동시작이 안 됨 | `install-autostart.bat`을 다시 실행하고 시작프로그램 폴더(`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup`)에 `HostScanWeb-autostart.vbs`가 있는지 확인 |
| 워치독이 계속 재시작만 반복 | `logs\watchdog.log` 확인. `server.js`가 즉시 크래시하는 원인(포트 충돌 등)을 먼저 해결 |

## 기여

이슈 및 PR을 환영합니다. 버그 리포트 시 Windows 버전, Node.js 버전, `logs\watchdog.log`(있다면)를 함께 첨부해 주세요.

## 라이선스

[MIT](LICENSE)
