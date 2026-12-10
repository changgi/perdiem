#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""index.html 의 한국어 문장 → 영문 사전(i18n.js) 빌드.

  python3 _mk_i18n.py            # i18n_source.json 의 사전으로 i18n.js·data/i18n-pairs.json 생성
  python3 _mk_i18n.py --list     # index.html 에서 뽑은 한국어 문장 목록(사전에 없는 것만)

사전은 {한국어: English} JSON 이다. 위치가 아니라 문장으로 맞추므로 문장을 하나 더해도
다른 문장의 영역이 밀리지 않는다. <script>·<style>·<noscript> 안의 글자는 대상이 아니다.
"""
from __future__ import annotations

import json
import pathlib
import re
import sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent
HANGUL = re.compile(r"[\uac00-\ud7af]")


class Collector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.nodes: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self.skip += 1
        for k, v in attrs:
            if k in ("aria-label", "title", "alt", "placeholder") and v and HANGUL.search(v):
                self.nodes.append(re.sub(r"\s+", " ", v).strip())

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript") and self.skip:
            self.skip -= 1

    def handle_data(self, d):
        if self.skip:
            return
        s = re.sub(r"\s+", " ", d).strip()
        if s and HANGUL.search(s):
            self.nodes.append(s)


def collect() -> list[str]:
    p = Collector()
    p.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    return list(dict.fromkeys(p.nodes))


def main() -> int:
    strings = collect()
    src = json.loads((ROOT / "i18n_source.json").read_text(encoding="utf-8"))
    missing = [s for s in strings if s not in src["dict"]]

    if "--list" in sys.argv:
        for s in missing:
            print(json.dumps(s, ensure_ascii=False) + ",")
        print(f"\n# {len(strings)} 문장 중 {len(missing)} 개 미번역", file=sys.stderr)
        return 0

    if missing:
        print(f"[!] {len(missing)} 문장이 사전에 없습니다:", file=sys.stderr)
        for s in missing[:20]:
            print("   ", s[:70], file=sys.stderr)
        return 1

    d = {s: src["dict"][s] for s in strings}
    title_en = src["dict"][strings[0]]
    meta = src["meta"]

    p = ROOT / "i18n.js"
    text = p.read_text(encoding="utf-8")
    body = json.dumps(d, ensure_ascii=False, indent=0)
    text = re.sub(r"var DICT = \{.*?\n\};", "var DICT = " + body + ";", text, count=1, flags=re.S)
    text = re.sub(r'var TITLE_EN = ".*?";', "var TITLE_EN = " + json.dumps(title_en, ensure_ascii=False) + ";", text, count=1)
    text = re.sub(r"var META_EN = \{.*?\};", "var META_EN = " + json.dumps(meta, ensure_ascii=False) + ";", text, count=1, flags=re.S)
    p.write_text(text, encoding="utf-8")

    (ROOT / "data/i18n-pairs.json").write_text(
        json.dumps({"title": title_en, "meta": meta, "dict": d}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    print(f"wrote {len(d)} keys → i18n.js, data/i18n-pairs.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
