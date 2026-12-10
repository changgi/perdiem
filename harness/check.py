#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""출시 전 점검 하네스 H1~H7.

  H1 파일·발행 메타·KO/EN 사전   H2 표본 엔진 수치   H3 비밀값·개인정보   H4 단위 테스트
  H5 화면 실조작                   H6 디자인 감사      H7 외부 의존(CDN 0)

빠른 점검(기본): H1·H2·H3·H4·H7
전체 점검: --with-e2e --with-audit  (브라우저 필요)

사용법: python3 harness/check.py [--with-e2e] [--with-audit] [--json 보고서경로]
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import struct
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
PB: list[tuple[str, str, bool, str]] = []
NODE_BIN = pathlib.Path("/workspace/.node/node-v22.23.5-linux-x64/bin")
NODE_PATH = str(NODE_BIN) + ":" + str(pathlib.Path("/workspace/.tools/node/bin"))
NODE = str(NODE_BIN / "node") if (NODE_BIN / "node").exists() else str(pathlib.Path("/workspace/.tools/node/bin/node"))


def ok(key: str, name: str, detail: str = "") -> None:
    PB.append((key, name, True, detail))
    print(f"  ✓ {key} {name}" + (f" — {detail}" if detail else ""))


def bad(key: str, name: str, detail: str = "") -> None:
    PB.append((key, name, False, detail))
    print(f"  ✗ {key} {name}" + (f" — {detail}" if detail else ""))


def png_size(path: pathlib.Path):
    with open(path, "rb") as fh:
        head = fh.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])


def h1_files() -> None:
    need = [
        "index.html", "og.png", "robots.txt", "sitemap.xml", "manifest.webmanifest",
        "assets/app.css", "assets/app.js", "assets/perdiem.js",
        "assets/favicon.svg", "assets/favicon-32.png", "assets/apple-touch-icon.png",
        "assets/icon-192.png", "assets/icon-512.png",
        "data/samples.js", "data/i18n-pairs.json", "i18n.js", "README.md", "LICENSE", "tests/perdiem.test.js",
    ]
    missing = [f for f in need if not (ROOT / f).exists()]
    if missing:
        bad("H1", "필수 파일", ",".join(missing))
    else:
        ok("H1", "필수 파일", f"{len(need)}개")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    meta_need = [
        'property="og:image"', 'property="og:image:width"', 'property="og:image:height"',
        'rel="canonical"', 'property="og:url"', 'rel="apple-touch-icon"', 'rel="icon"',
        'name="viewport"', 'name="twitter:card"', 'name="theme-color"', "application/ld+json",
    ]
    missing_meta = [m for m in meta_need if m not in html]
    if missing_meta:
        bad("H1", "발행 메타", ", ".join(missing_meta))
    else:
        ok("H1", "발행 메타", "og·canonical·아이콘·viewport·JSON-LD")

    size = png_size(ROOT / "og.png")
    if size == (1200, 630):
        ok("H1", "공유 카드 크기", "1200×630")
    else:
        bad("H1", "공유 카드 크기", str(size))

    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    if "<urlset" in sitemap and "perdiem" in sitemap:
        ok("H1", "sitemap", "URL 1건")
    else:
        bad("H1", "sitemap", "형식 오류")

    head = html.split("</head>", 1)[0]
    if re.search(r'<script id="lang-boot"', head):
        ok("H1", "lang-boot 선행", "head 안 · 본문 앞")
    else:
        bad("H1", "lang-boot 선행", "head 에 id=lang-boot 없음")

    # KO/EN 사전 — index.html 의 한글 텍스트 노드와 aria-label 이 모두 DICT 키로 있는지
    pairs = json.loads((ROOT / "data/i18n-pairs.json").read_text(encoding="utf-8"))["dict"]
    sys.path.insert(0, str(ROOT / "scripts"))
    from html.parser import HTMLParser

    class P(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.skip = 0
            self.nodes: list[str] = []

        def handle_starttag(self, tag, attrs):
            if tag in ("script", "style", "noscript"):
                self.skip += 1
            for k, v in attrs:
                if k in ("aria-label", "title", "alt", "placeholder") and v and re.search(r"[\uac00-\ud7af]", v):
                    self.nodes.append(re.sub(r"\s+", " ", v).strip())

        def handle_endtag(self, tag):
            if tag in ("script", "style", "noscript") and self.skip:
                self.skip -= 1

        def handle_data(self, d):
            if self.skip:
                return
            s = re.sub(r"\s+", " ", d).strip()
            if s and re.search(r"[\uac00-\ud7af]", s):
                self.nodes.append(s)

    parser = P()
    parser.feed(html)
    missing_keys = [n for n in dict.fromkeys(parser.nodes) if n not in pairs]
    if missing_keys:
        bad("H1", "KO/EN 사전 커버리지", f"{len(missing_keys)}개 누락 — {missing_keys[0][:40]}")
    else:
        ok("H1", "KO/EN 사전 커버리지", f"{len(set(parser.nodes))}/{len(pairs)} 키")


def h2_engine() -> None:
    script = r"""
import { analyze } from './assets/perdiem.js';
import { SAMPLE_BAD_KO, SAMPLE_CLEAN_KO, SAMPLE_BAD_EN, SAMPLE_CLEAN_EN } from './data/samples.js';
const bad = analyze(SAMPLE_BAD_KO);
const clean = analyze(SAMPLE_CLEAN_KO);
const en = analyze(SAMPLE_BAD_EN);
const enClean = analyze(SAMPLE_CLEAN_EN);
const got = {
  badScore: bad.score, badGrade: bad.grade, order: bad.axes.order, pay: bad.axes.pay,
  rows: bad.stats.rows, claimed: bad.stats.claimed, expected: bad.stats.expected, excess: bad.stats.excess,
  overPay: bad.stats.overPay, late: bad.stats.late, missingProof: bad.stats.missingProof, overlaps: bad.stats.overlaps,
  findings: bad.findings.length, high: bad.stats.highCount, med: bad.stats.medCount, low: bad.stats.lowCount,
  worst: bad.stats.worst.score, avg: bad.stats.avgRow,
  cleanScore: clean.score, cleanFindings: clean.findings.length, cleanExcess: clean.stats.excess,
  enScore: en.score, enFindings: en.findings.length, enCleanScore: enClean.score,
};
const want = {
  badScore: 81, badGrade: 'B', order: 10, pay: 10.7,
  rows: 12, claimed: 1646000, expected: 1480000, excess: 135000,
  overPay: 3, late: 2, missingProof: 1, overlaps: 1,
  findings: 15, high: 5, med: 7, low: 3,
  worst: 82, avg: 91.8,
  cleanScore: 100, cleanFindings: 0, cleanExcess: 0,
  enScore: 81, enFindings: 15, enCleanScore: 100,
};
const diff = Object.keys(want).filter((k) => {
  const a = got[k];
  const b = want[k];
  return typeof b === 'number' ? Math.abs(Number(a) - b) > 1e-9 : a !== b;
});
console.log(JSON.stringify({ ok: diff.length === 0, diff, got }));
"""
    (ROOT / ".engine_probe.mjs").write_text(script, encoding="utf-8")
    out = subprocess.run([NODE, str(ROOT / ".engine_probe.mjs")], cwd=ROOT, capture_output=True, text=True, timeout=120)
    (ROOT / ".engine_probe.mjs").unlink(missing_ok=True)
    try:
        data = json.loads(out.stdout.strip().splitlines()[-1])
    except Exception:
        bad("H2", "표본 엔진 수치", (out.stdout + out.stderr).strip()[-160:])
        return
    if data["ok"]:
        ok("H2", "표본 엔진 수치", "bad 81.0 B · clean 100.0 A+ · EN 동일")
    else:
        bad("H2", "표본 엔진 수치", "불일치 " + ", ".join(f"{k}={data['got'][k]}" for k in data["diff"]))


def h3_secrets() -> None:
    pats = [
        (re.compile(r"(AKIA[0-9A-Z]{16})"), "AWS 키"),
        (re.compile(r"(ghp_[A-Za-z0-9]{30,})"), "GitHub 토큰"),
        (re.compile(r"(sk-[A-Za-z0-9]{20,})"), "API 키"),
        (re.compile(r"\b\d{6}-?[1-4]\d{6}\b"), "주민등록번호꼴"),
    ]
    hits: list[str] = []
    for path in ROOT.rglob("*"):
        if not path.is_file() or "/node_modules/" in str(path) or "/.git/" in str(path):
            continue
        if path.suffix not in {".js", ".mjs", ".json", ".html", ".css", ".py", ".md", ".txt", ".xml", ".webmanifest"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for rx, name in pats:
            if rx.search(text):
                hits.append(f"{path.relative_to(ROOT)}:{name}")
    if hits:
        bad("H3", "비밀값·개인정보", ", ".join(hits[:4]))
    else:
        ok("H3", "비밀값·개인정보", "0건")


def h4_tests() -> None:
    env = {"PATH": NODE_PATH, "NODE_OPTIONS": "--require ./scripts/local-dns.cjs"}
    out = subprocess.run(
        [NODE, "node_modules/vitest/vitest.mjs", "run", "--pool=forks", "--reporter=dot"],
        cwd=ROOT, capture_output=True, text=True, timeout=240, env={**__import__("os").environ, **env},
    )
    tail = (out.stdout or "").strip().splitlines()
    line = next((l for l in tail if "Tests" in l), tail[-1] if tail else "")
    if out.returncode == 0:
        ok("H4", "단위 테스트", line.strip()[:60])
    else:
        bad("H4", "단위 테스트", line.strip()[:120])


def h7_cdn() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    ext = re.findall(r'(?:src|href)="(https?://[^"]+)"', html)
    ext = [u for u in ext if "changgi.github.io" not in u and "github.com" not in u and "changgi.archives.ai.kr" not in u]
    css = (ROOT / "assets/app.css").read_text(encoding="utf-8")
    font = re.findall(r"@import|url\((https?://[^)]+)\)", css)
    if ext or font:
        bad("H7", "외부 요청", ", ".join((ext + [str(f) for f in font])[:3]))
    else:
        ok("H7", "외부 요청", "CDN 0 · 자체 폰트 스택")


def h5_e2e() -> None:
    out = subprocess.run([sys.executable, "scripts/e2e_check.py"], cwd=ROOT, capture_output=True, text=True, timeout=600)
    line = next((l for l in reversed(out.stdout.splitlines()) if "통과" in l), "")
    if out.returncode == 0:
        ok("H5", "화면 실조작", line.strip())
    else:
        bad("H5", "화면 실조작", line.strip() or out.stdout[-160:])


def h6_audit() -> None:
    url = "https://changgi.github.io/perdiem/"
    out = subprocess.run(
        [sys.executable, "/workspace/scripts/design_17_audit.py", url, "--out-dir", str(ROOT / "reports/d17"), "--no-shots"],
        cwd=ROOT, capture_output=True, text=True, timeout=600,
    )
    m = re.search(r"(\d{2,3}\.\d)\s*([A-F]\+?)", out.stdout)
    if m:
        ok("H6", "디자인 감사(design-17)", f"{m.group(1)} {m.group(2)}")
    else:
        bad("H6", "디자인 감사(design-17)", out.stdout.strip()[-160:])


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--with-e2e", action="store_true")
    ap.add_argument("--with-audit", action="store_true")
    ap.add_argument("--json", default="")
    args = ap.parse_args()

    print("Perdiem 출시 전 점검")
    h1_files()
    h2_engine()
    h3_secrets()
    h4_tests()
    h7_cdn()
    if args.with_e2e:
        h5_e2e()
    if args.with_audit:
        h6_audit()

    passed = sum(1 for _, _, p, _ in PB if p)
    print(f"\n{passed}/{len(PB)} 통과")
    if args.json:
        pathlib.Path(args.json).write_text(
            json.dumps({"passed": passed, "total": len(PB), "items": [{"key": k, "name": n, "ok": p, "detail": d} for k, n, p, d in PB]},
                       ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    return 0 if passed == len(PB) else 1


if __name__ == "__main__":
    sys.exit(main())
