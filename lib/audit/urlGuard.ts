import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/**
 * SSRF guard for the URL audit. Only public http/https documents on ports 80/443 may be fetched:
 *   - no credentials in the URL (user:pass@)
 *   - localhost / *.local / *.internal / cloud metadata hostnames blocked
 *   - every IPv4/IPv6 literal or DNS answer must be a globally routable unicast address
 *     (loopback, RFC1918, CGNAT, link-local/metadata 169.254.0.0/16, ULA fc00::/7, multicast …)
 *   - DNS answers are resolved once, validated, and the connection is pinned to the validated address.
 */

export type UrlGuardCode = 'INVALID_URL' | 'SSRF_BLOCKED';

export type UrlGuardResult = { ok: true; url: URL } | { ok: false; code: UrlGuardCode; message: string };

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
  'instance-data',
  'metadata.azure.internal',
]);

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.lan', '.intranet', '.corp', '.localdomain'];

const ALLOWED_PORTS = new Set(['', '80', '443']);

function parseIPv4(ip: string): number[] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

export function isForbiddenIPv4(ip: string): boolean {
  const o = parseIPv4(ip);
  if (!o) return true;
  const [a, b] = o;
  if (a === 0) return true; // 0.0.0.0/8 "this network"
  if (a === 10) return true; // RFC1918
  if (a === 127) return true; // loopback
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
  if (a === 169 && b === 254) return true; // link-local + cloud metadata 169.254.169.254
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 0 && o[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && o[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking 198.18/15
  if (a === 198 && b === 51 && o[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && o[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast 224/4 + reserved 240/4 + broadcast
  return false;
}

function parseIPv6(input: string): number[] | null {
  let ip = input.toLowerCase();
  const zone = ip.indexOf('%');
  if (zone >= 0) ip = ip.slice(0, zone);
  if (!ip.includes(':')) return null;

  // Embedded IPv4 tail (e.g. ::ffff:127.0.0.1)
  let tailV4: number[] | null = null;
  const lastColon = ip.lastIndexOf(':');
  const tail = ip.slice(lastColon + 1);
  if (tail.includes('.')) {
    tailV4 = parseIPv4(tail);
    if (!tailV4) return null;
    ip = `${ip.slice(0, lastColon + 1)}${((tailV4[0] << 8) | tailV4[1]).toString(16)}:${((tailV4[2] << 8) | tailV4[3]).toString(16)}`;
  }

  const halves = ip.split('::');
  if (halves.length > 2) return null;
  const toGroups = (part: string): number[] | null => {
    if (!part) return [];
    const out: number[] = [];
    for (const g of part.split(':')) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
      out.push(parseInt(g, 16));
    }
    return out;
  };
  const head = toGroups(halves[0]);
  const rest = halves.length === 2 ? toGroups(halves[1]) : [];
  if (!head || !rest) return null;
  let groups: number[];
  if (halves.length === 2) {
    const zeros = 8 - head.length - rest.length;
    if (zeros < 0) return null;
    groups = [...head, ...Array(zeros).fill(0), ...rest];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  return groups;
}

export function isForbiddenIPv6(input: string): boolean {
  const g = parseIPv6(input);
  if (!g) return true;
  const allZero = g.every((x) => x === 0);
  if (allZero) return true; // ::
  if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true; // ::1 loopback
  // IPv4-mapped ::ffff:a.b.c.d
  if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff) {
    const v4 = `${g[6] >> 8}.${g[6] & 0xff}.${g[7] >> 8}.${g[7] & 0xff}`;
    return isForbiddenIPv4(v4);
  }
  // IPv4-compatible ::a.b.c.d (deprecated) and NAT64 64:ff9b::/96
  if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) {
    const v4 = `${g[6] >> 8}.${g[6] & 0xff}.${g[7] >> 8}.${g[7] & 0xff}`;
    return isForbiddenIPv4(v4);
  }
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) {
    const v4 = `${g[6] >> 8}.${g[6] & 0xff}.${g[7] >> 8}.${g[7] & 0xff}`;
    return isForbiddenIPv4(v4);
  }
  if ((g[0] & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((g[0] & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((g[0] & 0xffc0) === 0xfec0) return true; // site-local (deprecated) fec0::/10
  if ((g[0] & 0xff00) === 0xff00) return true; // multicast ff00::/8
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // documentation 2001:db8::/32
  if (g[0] === 0x2001 && g[1] === 0x0000) return true; // Teredo 2001::/32
  if (g[0] === 0x2002) return true; // 6to4 embeds an IPv4
  if (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true; // discard 100::/64
  return false;
}

/** Strip IPv6 brackets and lowercase. */
export function stripHostDecorations(hostname: string): string {
  return hostname.replace(/^\[/, '').replace(/\]$/, '').replace(/\.$/, '').toLowerCase();
}

export function isForbiddenIp(ip: string): boolean {
  const clean = stripHostDecorations(ip.trim());
  const family = isIP(clean);
  if (family === 4) return isForbiddenIPv4(clean);
  if (family === 6) return isForbiddenIPv6(clean);
  return true;
}

/** Pure URL validation (no DNS). */
export function validateAuditUrl(raw: string): UrlGuardResult {
  const input = (raw ?? '').trim();
  if (!input) return { ok: false, code: 'INVALID_URL', message: '진단할 주소를 입력해 주세요.' };
  if (input.length > 2048) return { ok: false, code: 'INVALID_URL', message: '주소가 너무 깁니다(2,048자 이하).' };

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return { ok: false, code: 'INVALID_URL', message: '올바른 주소 형식이 아닙니다. http:// 또는 https://로 시작하는 주소를 입력해 주세요.' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, code: 'SSRF_BLOCKED', message: 'http 또는 https 주소만 진단할 수 있습니다.' };
  }
  if (url.username || url.password) {
    return { ok: false, code: 'SSRF_BLOCKED', message: '로그인 정보가 들어 있는 주소는 진단할 수 없습니다.' };
  }
  if (!ALLOWED_PORTS.has(url.port)) {
    return { ok: false, code: 'SSRF_BLOCKED', message: '보안상 80(HTTP)·443(HTTPS) 포트만 진단할 수 있습니다.' };
  }

  const host = stripHostDecorations(url.hostname);
  if (!host) return { ok: false, code: 'INVALID_URL', message: '주소에서 도메인 이름을 찾지 못했습니다.' };

  const family = isIP(host);
  if (family !== 0) {
    if (isForbiddenIp(host)) {
      return { ok: false, code: 'SSRF_BLOCKED', message: '내부망·로컬·메타데이터 IP는 진단할 수 없습니다.' };
    }
    return { ok: true, url };
  }

  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) {
    return { ok: false, code: 'SSRF_BLOCKED', message: 'localhost·내부 도메인은 진단할 수 없습니다.' };
  }
  if (!host.includes('.')) {
    return { ok: false, code: 'SSRF_BLOCKED', message: '내부 네트워크 호스트 이름은 진단할 수 없습니다.' };
  }
  if (host.endsWith('.') || host.length > 253) {
    return { ok: false, code: 'INVALID_URL', message: '도메인 형식이 올바르지 않습니다.' };
  }
  return { ok: true, url };
}

export type ResolveResult =
  | { ok: true; address: string; family: 4 | 6; all: { address: string; family: 4 | 6 }[] }
  | { ok: false; code: 'SSRF_BLOCKED' | 'DNS_NOT_FOUND'; message: string };

export async function resolvePublicHost(hostname: string): Promise<ResolveResult> {
  const host = stripHostDecorations(hostname);
  const family = isIP(host);
  if (family === 4 || family === 6) {
    if (isForbiddenIp(host)) return { ok: false, code: 'SSRF_BLOCKED', message: '내부망·로컬·메타데이터 IP는 진단할 수 없습니다.' };
    return { ok: true, address: host, family, all: [{ address: host, family }] };
  }
  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s)) || !host.includes('.')) {
    return { ok: false, code: 'SSRF_BLOCKED', message: 'localhost·내부 도메인은 진단할 수 없습니다.' };
  }
  let answers: { address: string; family: number }[];
  try {
    answers = await lookup(host, { all: true, verbatim: true });
  } catch {
    return { ok: false, code: 'DNS_NOT_FOUND', message: `도메인 ‘${host}’의 주소를 찾지 못했습니다. 주소가 정확한지 확인해 주세요.` };
  }
  const valid = answers.filter((a) => a.family === 4 || a.family === 6) as { address: string; family: 4 | 6 }[];
  if (valid.length === 0) return { ok: false, code: 'DNS_NOT_FOUND', message: `도메인 ‘${host}’의 주소를 찾지 못했습니다.` };
  // Any private answer blocks the request (defends against mixed-record DNS rebinding tricks).
  for (const a of valid) {
    if (isForbiddenIp(a.address)) {
      return { ok: false, code: 'SSRF_BLOCKED', message: '이 도메인은 내부망 주소로 연결되어 진단할 수 없습니다.' };
    }
  }
  return { ok: true, address: valid[0].address, family: valid[0].family, all: valid };
}
