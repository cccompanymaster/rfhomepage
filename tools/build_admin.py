#!/usr/bin/env python3
"""
관리자 화면(/admin) 데이터 — 칼럼 대기열과 원고를 worker/admin-data.json 으로 묶습니다.

  python3 tools/build_admin.py        # build_columns.py 끝에서 자동으로도 돌아갑니다

이 파일은 사이트 정적 파일(assets)이 아니라 Cloudflare 워커(worker/index.js) 안에 묶여 배포되고,
워커가 관리자 비밀번호(ADMIN_PASSWORD)를 확인한 요청에만 내줍니다. 원고 JSON(content/)은
여전히 사이트에 올라가지 않습니다(.assetsignore).
"""
import glob
import html
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_columns import CLUSTERS, SITE, load_all  # noqa: E402

OUT = os.path.join(ROOT, 'worker', 'admin-data.json')
QUEUE = os.path.join(ROOT, 'content', 'column-queue.md')
STRICT_SINCE = '2026-11-19'          # check_columns.py --since 와 같은 날짜 (새 글 기준)


def text_of(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h or ''))).strip()


def parse_queue():
    rows, notes = [], []
    for line in open(QUEUE, encoding='utf-8').read().splitlines():
        if line.startswith('- ') or line.startswith('  '):
            notes.append(line.strip()[2:] if line.startswith('- ') else line.strip())
            continue
        if not line.startswith('| ') or line.startswith('| 상태') or line.startswith('|---'):
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) < 5:
            continue
        st, topic, kw, also, note = cells[:5]
        row = {'topic': topic, 'kw': kw, 'also': '' if also == '—' else also, 'note': note,
               'status': '기타', 'date': '', 'slug': '', 'reason': ''}
        m = re.match(r'발행\s+(\d{4}-\d{2}-\d{2})\s+/columns/([a-z0-9-]+)', st)
        if m:
            row.update(status='발행', date=m.group(1), slug=m.group(2))
        elif st.startswith('보류'):
            row.update(status='보류', reason=st.split(':', 1)[1].strip() if ':' in st else '')
        elif st == '대기':
            row['status'] = '대기'
        rows.append(row)
    return rows, notes


def flags_of(a, body_text):
    new = (a.get('date') or '') >= STRICT_SINCE
    f = []
    if not a.get('question') or not a.get('answer'):
        f.append('한 줄 답 없음')
    elif len(a['answer']) > 150:
        f.append(f'한 줄 답 {len(a["answer"])}자(150자 넘음)')
    if a['body'].count('<h2') < 3:
        f.append('소제목 3개 미만')
    if '<table' not in a['body'] and '<ul' not in a['body'] and '<ol' not in a['body']:
        f.append('표·목록 없음')
    if new and not re.search(r'href="https?://(?!noahhomepage\.co\.kr)', a['body']):
        f.append('출처 링크 없음')
    if new and len(body_text) < 1800:
        f.append(f'본문 짧음({len(body_text)}자)')
    return f


def refs_of(body):
    m = re.search(r'<ul class="refs">(.*?)</ul>', body, re.S)
    if not m:
        return []
    return [{'href': h, 'text': text_of(t)}
            for h, t in re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', m.group(1), re.S)]


def main():
    cols = load_all()
    queue, notes = parse_queue()
    out_cols = []
    for a in cols:
        body = a.get('body') or ''
        t = text_of(body)
        out_cols.append({
            'n': a.get('n'), 'slug': a['slug'], 'title': a.get('title', ''), 'kw': a.get('kw', ''),
            'cluster': a.get('cluster', ''), 'published': a.get('date', ''), 'updated': a.get('updated', ''),
            'readMin': a.get('readMin'), 'tags': a.get('tags') or [], 'desc': a.get('desc', ''),
            'question': a.get('question', ''), 'answer': a.get('answer', ''),
            'chars': len(t), 'h2': len(re.findall(r'<h2[ >]', body)),
            'refs': refs_of(body),
            'internal': sorted(set(re.findall(r'href="(/columns/[a-z0-9-]+)"', body))),
            'flags': flags_of(a, t),
            'url': f'{SITE}/columns/{a["slug"]}',
            'body': body,
        })
    data = {
        'generated': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'),
        'site': SITE,
        'strictSince': STRICT_SINCE,
        'clusters': {k: v['name'] for k, v in CLUSTERS.items()},
        'queueNotes': notes,
        'queue': queue,
        'columns': out_cols,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    waiting = sum(1 for r in queue if r['status'] == '대기')
    print(f'✓ 관리자 데이터 — 원고 {len(out_cols)}편 · 대기 {waiting}개 → worker/admin-data.json')


if __name__ == '__main__':
    main()
