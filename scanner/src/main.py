#!/usr/bin/env python3
"""
AstraNet Scanner — Main Entry Point
Orchestrates crawling + vulnerability detection with ThreadPoolExecutor.
Emits structured JSON events to stdout for the Node.js backend to consume.
"""

import argparse
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Dict, List, Set, Any

from scanner.crawler import WebCrawler, CrawledPage
from detectors.sqli import SQLiDetector
from detectors.xss import XSSDetector
from detectors.csrf import CSRFDetector
from detectors.headers import HeadersDetector
from detectors.lfi import LFIDetector
from detectors.ssrf import SSRFDetector
from detectors.techstack import TechStackDetector


def emit_event(event_type: str, data: Dict[str, Any]) -> None:
    """Emit a JSON event to stdout for the Node.js backend."""
    print(json.dumps({"type": event_type, "data": data}), flush=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="AstraNet Vulnerability Scanner")
    parser.add_argument("--url", required=True, help="Target URL to scan")
    parser.add_argument("--depth", type=int, default=2, help="Crawl depth (1-3)")
    parser.add_argument("--threads", type=int, default=5, help="Worker threads (1-10)")
    parser.add_argument("--job-id", required=True, help="Job ID for event tracking")
    parser.add_argument("--headers", type=str, help="JSON string of required custom headers")
    parser.add_argument("--cookies", type=str, help="JSON string of required custom cookies")
    parser.add_argument("--login-macro", type=str, help="JSON string of instructions for login macro")
    parser.add_argument("--engines", type=str, help="Comma separated list of enabled engines, e.g. SQLi,XSS,CSRF,Headers,LFI,SSRF")
    return parser.parse_args()


def _cookiejar_to_dict(cookiejar) -> Dict[str, str]:
    cookies: Dict[str, str] = {}
    for cookie in cookiejar:
        cookies[cookie.name] = cookie.value
    return cookies


def execute_login_macro(macro_json: str) -> Dict[str, str]:
    """
    Execute a simple login macro using stdlib urllib.

    Expected schema (minimal):
    {
      "steps": [
        {"method": "POST", "url": "https://.../login", "data": {"user": "...", "pass": "..."}, "headers": {}}
      ]
    }

    Also supports a shorthand schema:
    {"method": "POST", "url": "...", "data": { ... }, "headers": { ... }}
    """
    try:
        macro = json.loads(macro_json)
    except json.JSONDecodeError:
        raise ValueError("Invalid login macro JSON")

    steps = macro.get("steps") if isinstance(macro, dict) else None
    if not steps and isinstance(macro, dict) and "url" in macro:
        steps = [macro]

    if not steps:
        raise ValueError("Login macro must include steps")

    import http.cookiejar
    import urllib.request
    import urllib.parse

    cookiejar = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookiejar))

    for step in steps:
        method = str(step.get("method", "GET")).upper()
        url = step.get("url")
        if not url:
            continue

        data = step.get("data") or {}
        headers = step.get("headers") or {}

        encoded_data = None
        if method in ("POST", "PUT", "PATCH"):
            encoded_data = urllib.parse.urlencode(data).encode("utf-8")

        req = urllib.request.Request(url, data=encoded_data, headers=headers, method=method)
        with opener.open(req, timeout=10) as _response:
            pass

    return _cookiejar_to_dict(cookiejar)


def scan_page(page: CrawledPage, detectors: List[Any]) -> List[Dict[str, Any]]:
    """Run all detectors against a single crawled page."""
    vulnerabilities: List[Dict[str, Any]] = []

    for detector in detectors:
        try:
            results = detector.detect(page)
            vulnerabilities.extend(results)
        except Exception as e:
            detector_name = detector.__class__.__name__
            print(
                f"[Scanner] Detector {detector_name} error on {page.url}: {e}",
                file=sys.stderr,
            )
            # Surface the error as a warning event so the UI can display it
            emit_event("warning", {
                "detector": detector_name,
                "url": page.url,
                "error": str(e),
            })

    return vulnerabilities


def main() -> None:
    args = parse_args()
    target_url = args.url
    depth = min(max(args.depth, 1), 3)
    threads = min(max(args.threads, 1), 10)

    emit_event("progress", {
        "status": "started",
        "message": f"Starting scan of {target_url}",
        "percent": 0,
    })

    # Phase 1: Crawl
    emit_event("progress", {
        "status": "crawling",
        "message": f"Crawling {target_url} (depth={depth}, threads={threads})",
        "percent": 5,
    })

    crawler = WebCrawler(max_depth=depth, max_threads=threads, rate_limit=0.3)
    
    # Inject headers and cookies if provided
    if args.headers:
        try:
            custom_headers = json.loads(args.headers)
            crawler.headers.update(custom_headers)
        except json.JSONDecodeError:
            emit_event("warning", {"message": "Failed to parse custom headers JSON"})
    
    if args.cookies:
        try:
            custom_cookies = json.loads(args.cookies)
            crawler.cookies.update(custom_cookies)
        except json.JSONDecodeError:
            emit_event("warning", {"message": "Failed to parse custom cookies JSON"})

    # Check for login macro
    if args.login_macro:
        emit_event("progress", {
            "status": "macro",
            "message": "Executing login macro...",
            "percent": 2,
        })
        try:
            macro_cookies = execute_login_macro(args.login_macro)
            if macro_cookies:
                crawler.cookies.update(macro_cookies)
        except Exception as e:
            emit_event("warning", {"message": f"Login macro failed: {e}"})

    try:
        pages = crawler.crawl(target_url)
    except Exception as e:
        emit_event("progress", {
            "status": "error",
            "message": f"Crawl failed: {e}",
            "percent": 100,
        })
        sys.exit(1)

    total_pages = len(pages)
    emit_event("progress", {
        "status": "crawling",
        "message": f"Crawled {total_pages} pages. Starting vulnerability detection...",
        "percent": 30,
    })

    # Phase 2: Detect vulnerabilities using ThreadPoolExecutor
    all_detectors = {
        "SQLi": SQLiDetector(),
        "XSS": XSSDetector(),
        "CSRF": CSRFDetector(),
        "Headers": HeadersDetector(),
        "LFI": LFIDetector(),
        "SSRF": SSRFDetector(),
        "TechStack": TechStackDetector(),
    }

    enabled_engines = None
    if args.engines:
        enabled_engines = [e.strip() for e in args.engines.split(",") if e.strip()]

    detectors = []
    for name, inst in all_detectors.items():
        if not enabled_engines or name in enabled_engines:
            detectors.append(inst)

    all_vulnerabilities: List[Dict[str, Any]] = []
    scanned = 0

    with ThreadPoolExecutor(max_workers=threads) as executor:
        future_to_page = {
            executor.submit(scan_page, page, detectors): page
            for page in pages
        }

        for future in as_completed(future_to_page):
            page = future_to_page[future]
            scanned += 1
            percent = 30 + int((scanned / max(total_pages, 1)) * 65)

            try:
                vulns = future.result()
                for vuln in vulns:
                    vuln["url"] = vuln.get("url", page.url)
                    all_vulnerabilities.append(vuln)
                    emit_event("vulnerability", vuln)
            except Exception as e:
                print(
                    f"[Scanner] Error scanning {page.url}: {e}",
                    file=sys.stderr,
                )

            emit_event("progress", {
                "status": "scanning",
                "message": f"Scanned {scanned}/{total_pages}: {page.url}",
                "percent": percent,
            })

    # Summary
    severity_counts = {}
    for v in all_vulnerabilities:
        sev = v.get("severity", "info")
        severity_counts[sev] = severity_counts.get(sev, 0) + 1

    emit_event("progress", {
        "status": "completed",
        "message": (
            f"Scan complete. {total_pages} pages crawled, "
            f"{len(all_vulnerabilities)} vulnerabilities found."
        ),
        "percent": 100,
        "summary": severity_counts,
    })


if __name__ == "__main__":
    main()