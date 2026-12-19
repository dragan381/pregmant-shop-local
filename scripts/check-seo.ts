// FR-100, FR-103: every page has a unique title, a meta description, exactly one h1 and
// <html lang="sr-Latn">. Crawls a running app (`npm run build && npm run start`, then
// `npm run check:seo`; another address with SEO_BASE_URL=http://localhost:3100) from the home page
// and a few seed pages, following internal links. A link query other than `?strana=N` is not
// followed: sorted and filtered lists are `noindex` (FR-102) and would only repeat titles. Titles
// must be unique among indexable pages; every page needs the rest. A followed link that does not
// answer 200 is reported as broken. The crawl reads links, not the data source, so it keeps working
// after the Phase 9 data swap.

/** Pages checked even if no server-rendered link reaches them (the cart page and a search). */
export const SEED_PATHS = ["/", "/akcije", "/pretraga?q=cement", "/zahtev"];
const MAX_PAGES = 3000;
const CONCURRENCY = 6;
const SKIPPED_PREFIXES = ["/_next/", "/api/", "/admin", "/zahtev/provera"];

export interface PageFacts {
  lang: string | null;
  title: string | null;
  description: string | null;
  h1Count: number;
  noindex: boolean;
  links: string[];
}

export interface PageReport extends PageFacts {
  path: string;
  status: number;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };

export function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (_, name: string) => ENTITIES[name] ?? "");
}

function attributes(tag: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const match of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    found.set(match[1].toLowerCase(), decodeEntities(match[2] ?? match[3] ?? ""));
  }
  return found;
}

function metaContent(html: string, name: string): string | null {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (attrs.get("name")?.toLowerCase() === name) return attrs.get("content") ?? "";
  }
  return null;
}

/** The SEO facts of one HTML document. Inline scripts (the RSC payload) are ignored. */
export function analyseHtml(html: string): PageFacts {
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<svg\b[\s\S]*?<\/svg>/gi, "");
  const htmlTag = /<html\b[^>]*>/i.exec(markup)?.[0] ?? "";
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(markup)?.[1];
  const robots = metaContent(markup, "robots") ?? "";
  return {
    lang: attributes(htmlTag).get("lang") ?? null,
    title: title === undefined ? null : decodeEntities(title).trim(),
    description: metaContent(markup, "description"),
    h1Count: (markup.match(/<h1\b/gi) ?? []).length,
    noindex: /\bnoindex\b/i.test(robots),
    links: [...markup.matchAll(/<a\b[^>]*>/gi)].flatMap((tag) => {
      const href = attributes(tag[0]).get("href");
      return href === undefined ? [] : [href];
    }),
  };
}

/**
 * The path to crawl for a link, or null: other origins, files, technical routes and lists with a
 * query other than `strana` are not followed.
 */
export function crawlablePath(href: string, origin: string): string | null {
  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  if (SKIPPED_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return null;
  if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return null;
  const keys = [...new Set(url.searchParams.keys())];
  if (keys.some((key) => key !== "strana")) return null;
  const page = url.searchParams.get("strana");
  return page === null ? url.pathname : `${url.pathname}?strana=${page}`;
}

/** Every rule broken by the crawled pages, as readable lines. */
export function findSeoProblems(reports: PageReport[]): string[] {
  const problems: string[] = [];
  const pagesByTitle = new Map<string, string[]>();
  for (const report of reports) {
    const { path } = report;
    if (report.status !== 200) {
      problems.push(`${path}: HTTP ${report.status} (broken link or seed)`);
      continue;
    }
    if (report.lang !== "sr-Latn") problems.push(`${path}: <html lang="${report.lang ?? ""}">, expected "sr-Latn" (FR-103)`);
    if (report.title === null || report.title === "") problems.push(`${path}: no <title> (FR-100)`);
    if (report.description === null || report.description.trim() === "") problems.push(`${path}: no meta description (FR-100)`);
    if (report.h1Count !== 1) problems.push(`${path}: ${report.h1Count} h1 elements, expected 1 (FR-100)`);
    if (!report.noindex && report.title) pagesByTitle.set(report.title, [...(pagesByTitle.get(report.title) ?? []), path]);
  }
  for (const [title, paths] of pagesByTitle) {
    if (paths.length > 1) problems.push(`title "${title}" is used by ${paths.length} indexable pages: ${paths.join(", ")}`);
  }
  return problems;
}

async function fetchPage(origin: string, path: string): Promise<{ status: number; html: string }> {
  const response = await fetch(new URL(path, origin), { redirect: "manual", headers: { "user-agent": "pregmat-check-seo" } });
  return { status: response.status, html: response.status === 200 ? await response.text() : "" };
}

async function waitForServer(origin: string, seconds: number): Promise<void> {
  for (let attempt = 0; attempt < seconds; attempt += 1) {
    try {
      await fetch(origin);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`No server answers at ${origin}; start it with npm run build && npm run start`);
}

export async function crawl(origin: string, seeds: readonly string[] = SEED_PATHS): Promise<PageReport[]> {
  const queue = [...seeds];
  const seen = new Set(queue);
  const reports: PageReport[] = [];
  const worker = async () => {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      const { status, html } = await fetchPage(origin, path);
      const facts = analyseHtml(html);
      reports.push({ path, status, ...facts });
      for (const href of facts.links) {
        const next = crawlablePath(href, origin);
        if (next !== null && !seen.has(next) && seen.size < MAX_PAGES) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
  };
  // Workers re-check the queue until it stays empty, because pages add links while others load.
  while (queue.length > 0) await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return reports.sort((a, b) => a.path.localeCompare(b.path));
}

async function main(): Promise<void> {
  const origin = new URL(process.env.SEO_BASE_URL ?? "http://localhost:3000").origin;
  await waitForServer(origin, 90);
  const reports = await crawl(origin);
  const problems = findSeoProblems(reports);
  if (problems.length > 0) {
    console.error(`check:seo found ${problems.length} problem(s) on ${origin}:`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  const indexable = reports.filter((report) => !report.noindex).length;
  console.log(`check:seo OK (${reports.length} pages, ${indexable} indexable, on ${origin})`);
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
