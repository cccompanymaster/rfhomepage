import { DurableObject } from 'cloudflare:workers';
import sitemap from '../sitemap.xml';

// Only known public routes and fixed labels can become counter dimensions.
const pages = new Set([...sitemap.matchAll(/<loc>https:\/\/noahhomepage\.co\.kr([^<]*)<\/loc>/g)]
  .map(match => match[1].replace(/\/$/, '') || '/'));
for (const path of ['/checkout', '/intake', '/privacy', '/terms']) pages.add(path);
const sources = new Set(['direct', 'internal', 'naver', 'naver_ads', 'google', 'google_ads', 'other_search', 'social', 'ai', 'campaign', 'referral']);
const eventPages = {
  view: pages,
  brochure: new Set(['/', '/contact', '/pricing', '/process', '/references']),
  consult: new Set(['/contact']),
  order: new Set(['/checkout']),
  intake: new Set(['/intake']),
  purchase: new Set(['/checkout']),
};
const DAY = 86400000;
const koreanDate = (daysAgo = 0) => new Date(Date.now() + 9 * 3600000 - daysAgo * DAY).toISOString().slice(0, 10);
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;

export async function recordMetric(request, env) {
  const url = new URL(request.url);
  const reply = (status) => new Response(null, {status, headers: {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'}});
  if (request.method !== 'POST') return reply(405);
  if (request.headers.get('Origin') !== url.origin ||
      !['noahhomepage.co.kr', 'www.noahhomepage.co.kr', 'localhost', '127.0.0.1'].includes(url.hostname)) return reply(403);
  const event = request.headers.get('X-Noah-Event');
  const page = request.headers.get('X-Noah-Page');
  const source = request.headers.get('X-Noah-Source');
  if ((request.body && request.headers.get('Content-Length') !== '0') ||
      !Object.hasOwn(eventPages, event) || !eventPages[event].has(page) || !sources.has(source)) return reply(400);
  await env.METRICS.get(env.METRICS.idFromName('site')).record(event, page, source);
  return reply(204);
}

export async function readMetrics(url, env) {
  const start = url.searchParams.get('from') || koreanDate(6);
  const end = url.searchParams.get('to') || koreanDate();
  if (!validDate(start) || !validDate(end) || start > end || end > koreanDate() || start < koreanDate(89)) return null;
  return env.METRICS.get(env.METRICS.idFromName('site')).report(start, end);
}

export class SiteMetrics extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS counts (
      day TEXT NOT NULL, event TEXT NOT NULL, page TEXT NOT NULL, source TEXT NOT NULL, n INTEGER NOT NULL,
      PRIMARY KEY(day,event,page,source)
    ) WITHOUT ROWID`);
  }

  record(event, page, source) {
    const today = koreanDate();
    if (this.cleaned !== today) {
      this.sql.exec('DELETE FROM counts WHERE day < ?', koreanDate(89));
      this.cleaned = today;
    }
    this.sql.exec(`INSERT INTO counts(day,event,page,source,n) VALUES(?,?,?,?,1)
      ON CONFLICT(day,event,page,source) DO UPDATE SET n = n + 1`, today, event, page, source);
  }

  report(start, end) {
    const grouped = (dimension) => this.sql.exec(`SELECT ${dimension}, event, sum(n) AS n FROM counts
      WHERE day BETWEEN ? AND ? GROUP BY ${dimension}, event`, start, end).toArray();
    return {start, end, days: grouped('day'), pages: grouped('page'), sources: grouped('source')};
  }
}
