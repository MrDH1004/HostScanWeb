---
version: alpha
name: hostscan — localhost port radar
description: 로컬 PC에 떠 있는 포트를 스캔해 웹 호스트를 카드로 보여주는 개발자용 계기판. 항공 관제 레이더 스코프의 어두운 배경과 신호점, 개발자 터미널의 모노스페이스 데이터를 결합한다.
colors:
  bg: "#0b0e14"
  surface: "#131822"
  surface-2: "#1a2130"
  line: "#242d3d"
  line-2: "#313b4f"
  on-surface: "#e3e9f2"
  on-surface-muted: "#7f8ca6"
  on-surface-dim: "#55617a"
  primary: "#6a57e0"
  on-primary: "#ffffff"
  signal-live: "#34d39a"
  signal-api: "#f0a742"
  signal-idle: "#5a6782"
typography:
  brand:
    fontFamily: "Cascadia Code, SF Mono, Consolas, monospace"
    fontSize: "15px"
    fontWeight: "700"
    lineHeight: "1.2"
    letterSpacing: "0.5px"
  port:
    fontFamily: "Cascadia Code, SF Mono, Consolas, monospace"
    fontSize: "18px"
    fontWeight: "700"
    lineHeight: "1.1"
    letterSpacing: "0.5px"
    fontFeature: "tnum"
  title-md:
    fontFamily: "Segoe UI, Malgun Gothic, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: "600"
    lineHeight: "1.35"
  label-sm:
    fontFamily: "Segoe UI, Malgun Gothic, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: "600"
    lineHeight: "1.4"
  badge:
    fontFamily: "Cascadia Code, SF Mono, Consolas, monospace"
    fontSize: "9px"
    fontWeight: "700"
    lineHeight: "1"
    letterSpacing: "0.6px"
  code-xs:
    fontFamily: "Cascadia Code, SF Mono, Consolas, monospace"
    fontSize: "10px"
    fontWeight: "400"
    lineHeight: "1.35"
  meta:
    fontFamily: "Cascadia Code, SF Mono, Consolas, monospace"
    fontSize: "11px"
    fontWeight: "400"
    lineHeight: "1.4"
rounded:
  sm: "5px"
  DEFAULT: "8px"
  md: "9px"
  lg: "11px"
  full: "999px"
spacing:
  hair: "3px"
  xs: "6px"
  sm: "8px"
  md: "10px"
  card-y: "11px"
  card-x: "13px"
  bar: "16px"
  gutter: "20px"
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-y} {spacing.card-x}"
  card-hover:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.on-surface}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.DEFAULT}"
  badge-live:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.signal-live}"
    rounded: "{rounded.sm}"
  badge-api:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.signal-api}"
    rounded: "{rounded.sm}"
  badge-idle:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.signal-idle}"
    rounded: "{rounded.sm}"
  code-chip:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.on-surface-muted}"
    rounded: "{rounded.sm}"
---

# Overview

hostscan은 개발자가 자기 PC에 띄워 둔 로컬 서버들의 포트를 잊어버리는 문제를 푼다. 그래서 이 화면의 유일한 일은 **"지금 내 컴퓨터에서 브라우저로 열 수 있는 웹 호스트가 무엇인가"를 한눈에 보여주고, 클릭 한 번으로 들여보내는 것**이다.

레퍼런스는 두 가지다. 하나는 **1980년대 항공 관제 레이더 스코프** — 어두운 배경에 신호만 빛나고, 살아 있는 대상은 맥동한다. 다른 하나는 **개발자 터미널** — 포트 번호·PID·실행 경로 같은 기계적 데이터는 모노스페이스로 정렬돼야 신뢰가 간다. 이 둘의 교집합이 이 시스템의 성격을 정한다: 배경은 물러나고, 데이터가 발광한다.

의도적으로 피한 것: 크림색 배경 + 세리프, 형광 그린 단색 강조 같은 "AI가 만든 대시보드" 클리셰. 강조색은 형광 그린이 아니라 **페리윙클 인디고(primary)** 하나로 절제하고, 상태는 초록/앰버/슬레이트 신호색으로만 구분한다.

# Colors

색은 용도로 이름 붙인다. 수치가 아니라 역할을 기억하게 하기 위해서다.

- **bg / surface / surface-2** — 3단 깊이. `bg`는 스코프 바닥, `surface`는 카드, `surface-2`는 hover·눌린 상태. 세 값의 명도 차이는 작다(레이더처럼 배경은 거의 검다). 깊이는 밝기가 아니라 **테두리(line, line-2)** 로 표현한다.
- **on-surface / -muted / -dim** — 텍스트 3단. 제목은 `on-surface`, 보조 라벨은 `-muted`, 실행 경로·메타 같은 배경 정보는 `-dim`. dim은 "읽을 수 있지만 시선을 끌지 않는" 층이다.
- **primary (#7c6cff)** — 유일한 브랜드 강조. 스캔 라인, 활성 필터, 스캔 버튼, 포커스 링에만 쓴다. 여기저기 칠하지 않는다. 절제가 이 색의 힘이다.
- **signal-live / -api / -idle** — 상태 신호. `live`(초록)는 실제 열리는 웹뷰, `api`(앰버)는 HTTP 응답하나 페이지 아님, `idle`(슬레이트)은 시스템·비HTTP 포트. 이 세 색은 오직 점(dot)·좌측 바·배지에서만 등장한다.

# Typography

타이포는 **성격이 다른 두 종을 역할로 가른다.** 기계 데이터는 모노스페이스, 사람이 읽는 라벨은 산세리프.

- **port** — 이 시스템의 시그니처. 포트 번호는 카드의 정체성이므로 모노스페이스 `tnum`(tabular) 700으로 세워, 숫자 자릿수가 흔들리지 않게 세로로 정렬한다. 크기는 18px — 크지만 소리치지 않는 정도. (초기 시안의 26px는 과했다.)
- **brand / badge / code-xs / meta** — 전부 모노스페이스. 브랜드 워드마크부터 실행 경로 칩까지, "기계가 보고하는 값"이라는 톤을 일관되게 유지한다.
- **title-md / label-sm** — 산세리프. 페이지 제목(웹 앱 `<title>`)과 필터 라벨처럼 사람이 읽는 문장에만 쓴다.
- 시스템 폰트 스택만 사용한다(웹폰트 없음). 이 도구는 인터넷 없이도 떠야 하므로, 로딩 실패로 깨지는 웹폰트는 성격상 금물이다.

# Layout & Spacing

밀도가 곧 이 화면의 미덕이다. 개발자는 스크롤을 원치 않는다.

- **바깥은 넓게, 안은 좁게.** 페이지 거터는 `20px`로 여유를 두되, 카드 내부는 `11/13px` 패딩과 `6~8px` 간격으로 촘촘하게 짠다.
- **카드 높이는 3줄로 고정** — (1) 신호점 + 포트 + 배지, (2) 페이지 제목, (3) 실행 경로 칩 + 프로세스·PID. 커맨드라인은 여러 줄로 펼치지 않고 한 줄로 자른 뒤 전체는 툴팁에 맡긴다. 카드가 반으로 낮아진 이유가 여기 있다.
- 그리드는 `minmax(230px, 1fr)` 자동 채움. 화면이 넓어지면 열이 늘 뿐, 카드가 비대해지지 않는다.

# Elevation & Depth

그림자를 거의 쓰지 않는다. 레이더 스코프에는 그림자가 없다. 깊이는 **테두리 명도**로만 낸다: 평상시 `line`, hover 시 `line-2`. 유일하게 빛나는 것은 **live 신호점의 pulse** — `signal-live`가 바깥으로 6px 번졌다 사라지며 "이 포트는 살아 있다"를 말한다. 이 발광이 화면에서 유일하게 허락된 과장이다.

# Shapes

모서리는 부드럽지만 둥글지 않다. 카드 `11px`, 버튼·세그먼트 `8~9px`, 배지·칩 `5px`, 토글만 `full`. 스코프의 계기답게 각을 죽이되 장난스럽지 않은 선에서 멈춘다.

# Components

- **card** — 좌측 3px 바로 카테고리를 표시(live/api/idle). 웹뷰·API 카드는 `<a>`로 만들어 카드 전체가 클릭 영역이자 키보드 포커스 대상이 된다. hover 시 `surface-2` + `line-2` + 1px 상승.
- **button-primary (스캔)** — 유일한 채움 버튼. `primary` 배경에 흰 텍스트. 시스템에서 가장 강한 시각 요소이므로 딱 하나만 존재한다.
- **badge / code-chip** — 배지는 상태를, code-chip은 실행 경로를 담는다. 둘 다 모노스페이스로, 배경 위에서 한 단 가라앉힌 층.

# Do's and Don'ts

- **Do** — 강조는 primary 한 곳에만. 신호색은 점·바·배지에만.
- **Do** — 숫자(포트·PID)는 반드시 모노스페이스 tabular로.
- **Do** — 여백을 겁내지 말되, 카드 *내부*는 촘촘히.
- **Don't** — 형광 그린 단색 테마, 크림+세리프 클리셰로 회귀하지 말 것.
- **Don't** — 그림자를 층층이 쌓지 말 것. 깊이는 테두리로.
- **Don't** — 웹폰트를 불러오지 말 것(오프라인 동작 보장).
