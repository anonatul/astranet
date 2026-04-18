#!/usr/bin/env python3
"""
AstraNet Scanner - Main Entry Point
Spawned by Node.js backend for vulnerability scanning
"""

import argparse
import json
import sys
from typing import Any


def emit_event(event_type: str, data: dict) -> None:
    """Emit JSON event to stdout for Node.js to parse"""
    print(json.dumps({"type": event_type, "data": data}), flush=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="AstraNet Web Vulnerability Scanner")
    parser.add_argument("--url", required=True, help="Target URL to scan")
    parser.add_argument("--depth", type=int, default=2, help="Crawl depth (1-3)")
    parser.add_argument("--threads", type=int, default=5, help="Number of worker threads (1-10)")
    parser.add_argument("--job-id", required=True, help="Job ID for tracking")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    
    emit_event("progress", {"status": "started", "message": f"Starting scan of {args.url}"})
    
    try:
        from scanner.crawler import WebCrawler
        from detectors.sqli import SQLiDetector
        from detectors.xss import XSSDetector
        
        crawler = WebCrawler(
            max_depth=args.depth,
            max_threads=min(max(args.threads, 1), 10),
            rate_limit=1.0
        )
        
        emit_event("progress", {"status": "crawling", "message": f"Crawling {args.url} to depth {args.depth}"})
        
        pages = crawler.crawl(args.url)
        
        emit_event("progress", {"status": "scanning", "message": f"Scanning {len(pages)} pages for vulnerabilities"})
        
        sqli_detector = SQLiDetector()
        xss_detector = XSSDetector()
        
        for page in pages:
            vulnerabilities = []
            
            for form in page.get("forms", []):
                sqli_results = sqli_detector.detect(page["url"], form)
                vulnerabilities.extend(sqli_results)
                
                xss_results = xss_detector.detect(page["url"], form)
                vulnerabilities.extend(xss_results)
            
            for vuln in vulnerabilities:
                emit_event("vulnerability", {
                    "severity": vuln["severity"],
                    "url": page["url"],
                    "type": vuln["type"],
                    "description": vuln.get("description", "")
                })
        
        emit_event("progress", {"status": "completed", "message": f"Scan complete. Found {len(vulnerabilities)} vulnerabilities."})
        
    except Exception as e:
        emit_event("error", {"message": str(e)})
        sys.exit(1)


if __name__ == "__main__":
    main()