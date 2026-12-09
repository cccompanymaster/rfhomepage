"""Choose an editorial photograph for a column and render responsive markup."""
import html
import json
import re
from pathlib import Path

catalog = json.loads(Path(__file__).with_name("column-photos.json").read_text(encoding="utf-8"))
rules = [(re.compile(pattern), subject) for subject, pattern in catalog["rules"]]


def photo_id(slug):
    if slug in catalog["overrides"]:
        return catalog["overrides"][slug]
    return next((subject for pattern, subject in rules if pattern.search(slug)), catalog["default"])


def photo_url(slug, width=1200):
    return f"/assets/column-photos/{photo_id(slug)}-{width}.webp"


def thumbnail(slug):
    return (f'<img class="column-photo-thumb" src="{photo_url(slug, 480)}" width="480" height="270" '
            'loading="lazy" decoding="async" alt="">')


def figure(slug):
    small, large = photo_url(slug, 480), photo_url(slug)
    alt = html.escape(catalog["alt"][photo_id(slug)], quote=True)
    return (f'<figure class="column-photo"><img src="{large}" srcset="{small} 480w, {large} 1200w" '
            f'sizes="(max-width: 760px) 92vw, 760px" width="1200" height="675" alt="{alt}" decoding="async">'
            '<figcaption>AI로 제작한 설명용 이미지</figcaption></figure>')
