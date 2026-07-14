// server.js - 로컬호스트 포트 스캐너 대시보드 (Node 내장 모듈만 사용)
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const PORT = Number(process.env.HOSTSCAN_PORT) || 6326;
const PROBE_TIMEOUT = 1500;   // 각 포트 HTTP 프로빙 타임아웃(ms)
const PROBE_CONCURRENCY = 24; // 동시 프로빙 수
const SCAN_SCRIPT = path.join(__dirname, 'scan.ps1');

let lastScan = null; // 마지막 전체 스캔 결과 (서버 측 캐시)

// ---- 1) PowerShell 로 리스닝 포트 목록 수집 --------------------------------
function scanPorts() {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', SCAN_SCRIPT],
      { maxBuffer: 8 * 1024 * 1024, windowsHide: true, timeout: 15000 },
      (err, stdout) => {
        if (err) return reject(err);
        try {
          const text = stdout.trim();
          const parsed = text ? JSON.parse(text) : [];
          resolve(Array.isArray(parsed) ? parsed : [parsed]);
        } catch (e) {
          reject(new Error('스캔 결과 파싱 실패: ' + e.message));
        }
      }
    );
  });
}

// 리스닝 주소 목록에서 프로빙에 쓸 호스트 선택
// IPv4(0.0.0.0/127.0.0.1)가 있으면 127.0.0.1, IPv6 전용(::1/::)이면 ::1
function probeHost(addresses) {
  const addrs = addresses || [];
  const hasV4 = addrs.some((a) => a && a.indexOf(':') === -1);
  return hasV4 ? '127.0.0.1' : '::1';
}

// ---- 2) 개별 포트 HTTP 프로빙 ---------------------------------------------
function probeHttp(port, host) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: host || '127.0.0.1', port, path: '/', timeout: PROBE_TIMEOUT,
        headers: { 'User-Agent': 'HostScanWeb', 'Accept': 'text/html,*/*' } },
      (res) => {
        const ctype = String(res.headers['content-type'] || '').toLowerCase();
        const server = res.headers['server'] || null;
        const isHtml = ctype.includes('text/html') ||
                       ctype.includes('application/xhtml');
        let body = '';
        res.on('data', (chunk) => {
          if (body.length < 65536) body += chunk;
          else res.destroy();
        });
        res.on('end', () => finish());
        res.on('close', () => finish());
        let done = false;
        function finish() {
          if (done) return;
          done = true;
          let title = null;
          // 정상 응답(2xx/3xx)만 제목 추출 — 404 등 에러 페이지 제목("Not Found")은 무시
          if ((isHtml || ctype === '') && res.statusCode < 400) {
            const m = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
            if (m) title = m[1].replace(/\s+/g, ' ').trim().slice(0, 120);
          }
          resolve({
            http: true,
            https: false,
            html: isHtml || (title != null),
            status: res.statusCode,
            contentType: ctype || null,
            server,
            title,
          });
        }
      }
    );
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

// ---- 3) 동시성 제한 프로빙 러너 -------------------------------------------
async function probeAll(ports) {
  const results = new Array(ports.length);
  let idx = 0;
  async function worker() {
    while (idx < ports.length) {
      const i = idx++;
      results[i] = await probeHttp(ports[i].port, probeHost(ports[i].addresses));
    }
  }
  const workers = [];
  for (let i = 0; i < Math.min(PROBE_CONCURRENCY, ports.length); i++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

// ---- 4) 분류 --------------------------------------------------------------
// webview: 실제 HTML 앱  |  api: HTML 아닌 HTTP 응답  |  system: 시스템 HTTP.sys
// tcp: HTTP 무응답
// portInfo: { pid, name } — 시스템 포트 판별에 사용
function isSystemEndpoint(probe, portInfo) {
  // ① System 프로세스(PID 4)가 소유한 포트
  if (portInfo.pid === 4 || portInfo.name === 'System') return true;
  // ② HTTP.sys 오류 페이지 (실제 앱이 아닌 커널 HTTP 스택의 4xx/5xx 응답)
  const server = String(probe.server || '').toLowerCase();
  if (server.includes('microsoft-httpapi') && probe.status >= 400) return true;
  return false;
}

function classify(probe, portInfo) {
  if (!probe || !probe.http) return 'tcp';
  if (isSystemEndpoint(probe, portInfo)) return 'system';
  // HTTP 에러 응답(404 Not Found 등)은 실제 페이지가 아니므로 웹뷰에서 제외 → API로 분류
  if (probe.status >= 400) return 'api';
  return probe.html ? 'webview' : 'api';
}

// ---- 5) 스캔 + 프로빙 통합 ------------------------------------------------
// 프로빙 결과 1건을 카드 아이템으로 변환
function buildItem(p, probe) {
  return {
    port: p.port,
    pid: p.pid,
    name: p.name,
    cmd: p.cmd || null,
    addresses: p.addresses || [],
    category: classify(probe, p),
    status: probe ? probe.status : null,
    contentType: probe ? probe.contentType : null,
    server: probe ? probe.server : null,
    title: probe ? probe.title : null,
    url: 'http://localhost:' + p.port,
  };
}

// 정렬: webview -> api -> system -> tcp, 그다음 포트 오름차순
function sortItems(items) {
  const rank = { webview: 0, api: 1, system: 2, tcp: 3 };
  items.sort((a, b) => (rank[a.category] - rank[b.category]) || (a.port - b.port));
  return items;
}

function summarize(items) {
  return {
    scannedAt: new Date().toISOString(),
    counts: {
      webview: items.filter((x) => x.category === 'webview').length,
      api: items.filter((x) => x.category === 'api').length,
      system: items.filter((x) => x.category === 'system').length,
      tcp: items.filter((x) => x.category === 'tcp').length,
      total: items.length,
    },
    items,
  };
}

// 전체 스캔: PowerShell 포트 열거 → 전 포트 프로빙 (느림, 신규/종료 포트까지 확정)
async function fullScan() {
  const ports = await scanPorts();
  const probes = await probeAll(ports);
  const items = sortItems(ports.map((p, i) => buildItem(p, probes[i])));
  const data = summarize(items);
  lastScan = data; // 서버 측 캐시 갱신
  return data;
}

// 빠른 스캔: 클라이언트가 넘긴 알려진 포트 목록만 재프로빙 (PowerShell 열거 생략 → 빠름)
// pid/name/cmd/addresses 는 클라이언트 캐시 값을 재사용한다.
async function fastScan(portInfos) {
  const ports = (portInfos || []).filter(
    (p) => p && Number.isInteger(p.port) && p.port > 0 && p.port <= 65535
  );
  if (ports.length === 0) return { ...summarize([]), partial: true };
  const probes = await probeAll(ports);
  const items = sortItems(ports.map((p, i) => buildItem(p, probes[i])));
  return { ...summarize(items), partial: true };
}

// ---- 6) 프로세스 강제 종료 -------------------------------------------------
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) { req.destroy(); reject(new Error('요청 본문이 너무 큽니다')); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch (e) { reject(new Error('JSON 파싱 실패: ' + e.message)); }
    });
    req.on('error', reject);
  });
}

// taskkill /F(강제) /T(자식 프로세스 트리 포함)로 종료
function killProcess(pid) {
  return new Promise((resolve, reject) => {
    execFile(
      'taskkill',
      ['/PID', String(pid), '/F', '/T'],
      { windowsHide: true, timeout: 10000 },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr || err.message));
        resolve(stdout);
      }
    );
  });
}

// ---- 7) HTTP 서버 ---------------------------------------------------------
const server = http.createServer(async (req, res) => {
  if (req.url === '/api/scan') {
    try {
      const data = await fullScan();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
                           'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }
  if (req.url === '/api/scan/fast' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const data = await fastScan(Array.isArray(body.ports) ? body.ports : []);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
                           'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }
  if (req.url === '/api/kill' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const pid = Number(body.pid);
      if (!Number.isInteger(pid) || pid <= 0) throw new Error('유효하지 않은 PID');
      if (pid === 4) throw new Error('시스템 프로세스는 종료할 수 없습니다');
      if (pid === process.pid) throw new Error('HostScanWeb 서버 프로세스는 종료할 수 없습니다');
      await killProcess(pid);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true }));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }
  // 정적: index.html
  const file = path.join(__dirname, 'public', 'index.html');
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(500);
      res.end('index.html 로드 실패: ' + err.message);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buf);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('HostScanWeb 실행 중  ->  http://localhost:' + PORT);
});
