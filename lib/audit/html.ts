/**
 * Lightweight, dependency-free HTML extraction for the URL audit.
 *
 * Zero external libraries so the Amplify build stays small: tags/meta/headings/JSON-LD blocks
 * are pulled out with targeted regular expressions, and visible text is derived from the
 * markup with scripts/styles/templates/svg removed. It is not a full HTML5 tree builder —
 * that is deliberate; audit signals only need the document's head, headings, body text and
 * structured-data blocks.
 */

export interface HeadingNode {
  level: 1 | 2 | 3;
  text: string;
}

export interface PageSignals {
  phones: string[];
  telLinks: string[];
  addresses: string[];
  hours: string[];
  prices: string[];
  hasHoursKeyword: boolean;
  hasPriceKeyword: boolean;
  hasAddressKeyword: boolean;
}

export interface ParsedHtml {
  lang: string | null;
  title: string | null;
  metaDescription: string | null;
  robots: string | null;
  og: { title: string | null; description: string | null; image: string | null; url: string | null; type: string | null; siteName: string | null };
  canonical: string | null;
  hasViewport: boolean;
  headings: HeadingNode[];
  headingCounts: { h1: number; h2: number; h3: number; h4to6: number };
  jsonLdBlocks: string[];
  text: string;
  excerpt: string;
  wordCount: number;
  charCount: number;
  counts: {
    tables: number;
    lists: number;
    listItems: number;
    images: number;
    imagesWithAlt: number;
    links: number;
    details: number;
    paragraphs: number;
  };
  hasFaqMarkup: boolean;
  signals: PageSignals;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  middot: '·',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  times: '×',
  copy: '©',
  reg: '®',
  trade: '™',
  won: '₩',
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]{1,15});/g, (match, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

export function normalizeText(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

/** Attribute parser for a single tag's attribute string. Handles double/single/unquoted values. */
export function parseAttributes(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const body = tag.replace(/^<\s*[a-zA-Z0-9:-]+/, '').replace(/\/?>$/, '');
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    const name = m[1].toLowerCase();
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (!(name in out)) out[name] = decodeEntities(value);
  }
  return out;
}

function blockText(html: string): string {
  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|tr|h[1-6]|section|article|header|footer|nav|aside|main|dt|dd|blockquote|table)\s*>/gi, '\n');
  return decodeEntities(withBreaks.replace(/<[^>]*>/g, ' '))
    .replace(/[ \t\f\v\u00a0]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export function isQuestionText(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/[?？]\s*$/.test(t)) return true;
  // Korean interrogative endings without a question mark: "어떤 치과가 좋을까요", "어디에 있나요" …
  return /(?:인가요|일까요|할까요|될까요|있나요|있을까요|하나요|되나요|드나요|얼마예요|얼마인가요|어디야|어디에요|뭐예요|뭔가요|무엇인가요|좋은가요|잘하나요)\s*$/u.test(t);
}

const PHONE_RE = /(?:\+82[-\s.]?)?(?:\(0\d{1,2}\)|0\d{1,2})[-\s.]?\d{3,4}[-\s.]?\d{4}|(?:15|16|18)\d{2}[-\s]?\d{4}/g;
const ADDRESS_RE =
  /(?:서울(?:특별시|시)?|부산(?:광역시|시)?|대구(?:광역시|시)?|인천(?:광역시|시)?|광주(?:광역시|시)?|대전(?:광역시|시)?|울산(?:광역시|시)?|세종(?:특별자치시|시)?|경기도?|강원(?:특별자치도|도)?|충청북도|충북|충청남도|충남|전라북도|전북|전라남도|전남|경상북도|경북|경상남도|경남|제주(?:특별자치도|도)?)\s*[가-힣]{1,10}(?:시|군|구)\s*[가-힣0-9]{1,12}(?:로|길)\s*\d+(?:-\d+)?(?:\s*\(?[^)\n]{0,24}\))?/g;
const HOURS_RE =
  /(?<![가-힣])(?:평일|주말|공휴일|매일|월|화|수|목|금|토|일)[^\n.]{0,14}?\d{1,2}(?::\d{2}|시)\s*(?:[-~–]|부터)\s*\d{1,2}(?::\d{2}|시)?|(?:영업시간|운영시간|진료시간|접수시간|상담시간|오픈시간)\s*[:：]?\s*[^\n]{2,44}|연중무휴|24시간\s*(?:운영|영업|진료|상담)|24\s*hours/gi;
const PRICE_RE = /\d{1,3}(?:,\d{3})+\s*원|\d+\s*(?:만\s*원|천\s*원|만원|원)(?![가-힣])/g;

function uniq(list: string[], max: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    const v = normalizeText(raw);
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
    if (out.length >= max) break;
  }
  return out;
}

export function parseHtml(html: string): ParsedHtml {
  const source = html.replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, ' ');

  // 1) JSON-LD blocks first (they live inside <script> which is removed for text extraction).
  const jsonLdBlocks: string[] = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = scriptRe.exec(source))) {
    const attrs = parseAttributes(`<script ${sm[1]}>`);
    if ((attrs.type ?? '').toLowerCase().includes('ld+json')) {
      const raw = sm[2].trim();
      if (raw) jsonLdBlocks.push(raw);
    }
  }

  // 2) Visible document without scripts/styles/embedded media.
  const visible = source.replace(/<\s*(script|style|noscript|template|svg|iframe|canvas|object)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, ' ');
  const headMatch = visible.match(/<\s*head\b[^>]*>([\s\S]*?)<\/\s*head\s*>/i);
  const headHtml = headMatch ? headMatch[1] : '';

  const titleMatch = visible.match(/<\s*title\b[^>]*>([\s\S]*?)<\/\s*title\s*>/i);
  const title = titleMatch ? normalizeText(decodeEntities(titleMatch[1].replace(/<[^>]*>/g, ' '))) || null : null;

  const htmlTag = visible.match(/<\s*html\b[^>]*>/i)?.[0] ?? '';
  const lang = htmlTag ? (parseAttributes(htmlTag).lang ?? null) : null;

  let metaDescription: string | null = null;
  let robots: string | null = null;
  let canonical: string | null = null;
  let hasViewport = false;
  const og: ParsedHtml['og'] = { title: null, description: null, image: null, url: null, type: null, siteName: null };

  const metaRe = /<\s*(meta|link)\b[^>]*>/gi;
  let mm: RegExpExecArray | null;
  while ((mm = metaRe.exec(headHtml || visible))) {
    const attrs = parseAttributes(mm[0]);
    const tagName = mm[1].toLowerCase();
    if (tagName === 'meta') {
      const key = (attrs.name ?? attrs.property ?? attrs.itemprop ?? '').toLowerCase();
      const content = attrs.content ?? '';
      if (key === 'description' && !metaDescription) metaDescription = normalizeText(content) || null;
      else if (key === 'robots' && !robots) robots = normalizeText(content) || null;
      else if (key === 'viewport') hasViewport = true;
      else if (key === 'og:title' && !og.title) og.title = normalizeText(content) || null;
      else if (key === 'og:description' && !og.description) og.description = normalizeText(content) || null;
      else if (key === 'og:image' && !og.image) og.image = normalizeText(content) || null;
      else if (key === 'og:url' && !og.url) og.url = normalizeText(content) || null;
      else if (key === 'og:type' && !og.type) og.type = normalizeText(content) || null;
      else if (key === 'og:site_name' && !og.siteName) og.siteName = normalizeText(content) || null;
    } else if (tagName === 'link') {
      const rel = (attrs.rel ?? '').toLowerCase().split(/\s+/);
      if (rel.includes('canonical') && attrs.href && !canonical) canonical = normalizeText(attrs.href);
    }
  }

  // 3) Headings h1–h3 (in order) + count of h4–h6.
  const headings: HeadingNode[] = [];
  const hRe = /<\s*h([1-3])\b[^>]*>([\s\S]*?)<\/\s*h\1\s*>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = hRe.exec(visible)) && headings.length < 120) {
    const text = normalizeText(decodeEntities(hm[2].replace(/<[^>]*>/g, ' ')));
    if (text) headings.push({ level: Number(hm[1]) as 1 | 2 | 3, text: text.slice(0, 200) });
  }
  const headingCounts = {
    h1: headings.filter((h) => h.level === 1).length,
    h2: headings.filter((h) => h.level === 2).length,
    h3: headings.filter((h) => h.level === 3).length,
    h4to6: (visible.match(/<\s*h[4-6]\b/gi) ?? []).length,
  };

  // 4) Structure counts.
  const counts = {
    tables: (visible.match(/<\s*table\b/gi) ?? []).length,
    lists: (visible.match(/<\s*(?:ul|ol)\b/gi) ?? []).length,
    listItems: (visible.match(/<\s*li\b/gi) ?? []).length,
    images: (visible.match(/<\s*img\b/gi) ?? []).length,
    imagesWithAlt: 0,
    links: (visible.match(/<\s*a\b[^>]*href=/gi) ?? []).length,
    details: (visible.match(/<\s*details\b/gi) ?? []).length,
    paragraphs: (visible.match(/<\s*p\b/gi) ?? []).length,
  };
  const imgRe = /<\s*img\b[^>]*>/gi;
  let im: RegExpExecArray | null;
  const telLinks: string[] = [];
  while ((im = imgRe.exec(visible))) {
    const attrs = parseAttributes(im[0]);
    if (attrs.alt && attrs.alt.trim().length > 0) counts.imagesWithAlt += 1;
  }
  const aRe = /<\s*a\b[^>]*>/gi;
  let am: RegExpExecArray | null;
  while ((am = aRe.exec(visible))) {
    const attrs = parseAttributes(am[0]);
    if (attrs.href && /^tel:/i.test(attrs.href)) telLinks.push(attrs.href.replace(/^tel:/i, ''));
  }

  // 5) Visible body text.
  const bodyMatch = visible.match(/<\s*body\b[^>]*>([\s\S]*)<\s*\/\s*body\s*>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : visible;
  const text = blockText(bodyHtml);
  const tokens = text.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t));
  const wordCount = tokens.length;
  const charCount = text.replace(/\s+/g, '').length;
  const excerpt = text.slice(0, 220);

  // 6) Local-business signals.
  const phones = uniq([...(text.match(PHONE_RE) ?? []), ...telLinks], 5);
  const addresses = uniq(
    [
      ...(text.match(ADDRESS_RE) ?? []),
      ...text
        .split('\n')
        .filter((line) => /(?:주소|오시는\s*길|찾아오시는\s*길|위치)\s*[:：]/u.test(line))
        .map((line) => line.replace(/^.*?(?:주소|오시는\s*길|찾아오시는\s*길|위치)\s*[:：]\s*/u, '').slice(0, 90)),
    ],
    4,
  );
  const hours = uniq(text.match(HOURS_RE) ?? [], 4);
  const prices = uniq(text.match(PRICE_RE) ?? [], 6);

  const signals: PageSignals = {
    phones,
    telLinks: uniq(telLinks, 4),
    addresses,
    hours,
    prices,
    hasHoursKeyword: /(?:영업시간|운영시간|진료시간|접수시간|상담시간|오픈|브레이크\s*타임|연중무휴|24시간)/u.test(text),
    hasPriceKeyword: /(?:가격|요금|비용|진료비|시술비|상담비|메뉴|가격표|원부터|만원부터)/u.test(text),
    hasAddressKeyword: /(?:주소|오시는\s*길|찾아오시는\s*길|위치)/u.test(text),
  };

  const hasFaqHeading = headings.some((h) => /(?:FAQ|자주\s*묻는|Q\s*&\s*A|질문과\s*답)/iu.test(h.text)) || counts.details > 0;
  const hasFaqMarkup = hasFaqHeading || /(?:^|\n)\s*Q\s*[.1]/u.test(text);

  return {
    lang,
    title,
    metaDescription,
    robots,
    og,
    canonical,
    hasViewport,
    headings,
    headingCounts,
    jsonLdBlocks,
    text,
    excerpt,
    wordCount,
    charCount,
    counts,
    hasFaqMarkup,
    signals,
  };
}
