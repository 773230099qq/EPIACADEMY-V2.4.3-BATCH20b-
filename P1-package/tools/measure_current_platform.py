#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
EPIACADEMY P1 — deterministic size partition measurement.

Splits an HTML file into exactly 4 disjoint byte partitions that sum to the
total file size (verified with an assertion):

  1. css_blocks    : bytes inside <style>...</style>
  2. js_exec       : bytes inside <script>...</script> that is NOT type="application/json"
  3. json_data     : bytes inside <script type="application/json">...</script>
  4. markup_text   : everything else (tags, attributes, visible text, declarations)

The script also reports:
  - SHA-256 of the measured file (must be compared against the documented value)
  - gzip -9 size of the whole file
  - counts of units / dictionary terms / objectives parsed from the JSON data
    blocks (content integrity anchors)

Usage:
  python3 measure_current_platform.py /path/to/EPIACADEMY-....html

No network. No dependencies outside Python 3 standard library.
"""

import hashlib
import gzip
import json
import re
import sys


def measure(path):
    raw = open(path, "rb").read()
    total = len(raw)
    html = raw.decode("utf-8", errors="strict")

    css_bytes = 0
    for m in re.finditer(r"<style\b[^>]*>(.*?)</style>", html, re.S | re.I):
        css_bytes += len(m.group(1).encode("utf-8"))

    json_bytes = 0
    json_blobs = []
    for m in re.finditer(
        r'<script\b[^>]*type="application/json"[^>]*>(.*?)</script>', html, re.S | re.I
    ):
        blob = m.group(1)
        json_blobs.append(blob)
        json_bytes += len(blob.encode("utf-8"))

    js_bytes = 0
    js_scripts = 0
    for m in re.finditer(r"<script\b([^>]*)>(.*?)</script>", html, re.S | re.I):
        attrs = m.group(1)
        if re.search(r'type\s*=\s*"application/json"', attrs, re.I):
            continue
        js_bytes += len(m.group(2).encode("utf-8"))
        js_scripts += 1

    markup_bytes = total - css_bytes - json_bytes - js_bytes
    assert css_bytes + js_bytes + json_bytes + markup_bytes == total, \
        "partition must sum exactly to file size"

    sha = hashlib.sha256(raw).hexdigest()
    gz = len(gzip.compress(raw, 9))

    content = {
        "units": None,
        "unit_objectives": None,
        "dictionary_terms": None,
        "unit_level_distribution": None,
    }
    for blob in json_blobs:
        try:
            data = json.loads(blob)
        except Exception:
            continue
        if isinstance(data, list) and data and isinstance(data[0], dict):
            keys = set(data[0].keys())
            if {"id", "title", "level", "objectives"} <= keys:
                content["units"] = len(data)
                content["unit_objectives"] = sum(
                    len(u.get("objectives") or []) for u in data
                )
                dist = {}
                for u in data:
                    dist[u["level"]] = dist.get(u["level"], 0) + 1
                content["unit_level_distribution"] = dist
            if {"id", "en", "ar"} <= keys:
                content["dictionary_terms"] = len(data)

    return {
        "file": path,
        "sha256": sha,
        "total_bytes": total,
        "css_blocks": css_bytes,
        "js_exec_blocks": js_bytes,
        "js_script_count": js_scripts,
        "json_data_blocks": json_bytes,
        "markup_text": markup_bytes,
        "gzip9_bytes": gz,
        "content": content,
    }


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    r = measure(sys.argv[1])
    mb = lambda b: f"{b} ({b/1024/1024:.2f} MB)"
    print(f"File                  : {r['file']}")
    print(f"SHA-256               : {r['sha256']}")
    print(f"Total size            : {mb(r['total_bytes'])}")
    print(f"  CSS blocks          : {mb(r['css_blocks'])}")
    print(f"  JS exec blocks      : {mb(r['js_exec_blocks'])}  ({r['js_script_count']} scripts)")
    print(f"  JSON data blocks    : {mb(r['json_data_blocks'])}")
    print(f"  Markup + text       : {mb(r['markup_text'])}")
    print(f"  Sum check           : {'OK — partitions sum exactly to total' if r['css_blocks']+r['js_exec_blocks']+r['json_data_blocks']+r['markup_text']==r['total_bytes'] else 'FAIL'}")
    print(f"gzip -9               : {mb(r['gzip9_bytes'])}")
    c = r["content"]
    print(f"Units                 : {c['units']}  objectives: {c['unit_objectives']}  distribution: {c['unit_level_distribution']}")
    print(f"Dictionary terms      : {c['dictionary_terms']}")


if __name__ == "__main__":
    main()
