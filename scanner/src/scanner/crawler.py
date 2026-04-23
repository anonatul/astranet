"""
Web Crawler with ThreadPoolExecutor for concurrent page fetching.
Respects rate limits and stays within the target domain.
"""

import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from typing import List, Set, Dict, Optional
from urllib.parse import urljoin, urlparse
from html.parser import HTMLParser


@dataclass
class FormData:
    """Represents an HTML form found during crawling."""
    action: str
    method: str
    inputs: List[Dict[str, str]]


@dataclass
class CrawledPage:
    """Represents a crawled page with its extracted data."""
    url: str
    html: str = ""
    status_code: int = 0
    headers: Dict[str, str] = field(default_factory=dict)
    forms: List[FormData] = field(default_factory=list)
    links: List[str] = field(default_factory=list)


class _LinkFormParser(HTMLParser):
    """Extract links and forms from HTML using stdlib only."""

    def __init__(self):
        super().__init__()
        self.links: List[str] = []
        self.forms: List[Dict] = []
        self._current_form: Optional[Dict] = None

    def handle_starttag(self, tag: str, attrs: list) -> None:
        attrs_dict = dict(attrs)

        if tag == "a" and "href" in attrs_dict:
            self.links.append(attrs_dict["href"])

        if tag == "form":
            self._current_form = {
                "action": attrs_dict.get("action", ""),
                "method": attrs_dict.get("method", "get").lower(),
                "inputs": [],
            }

        if tag in ("input", "textarea", "select") and self._current_form is not None:
            inp = {
                "name": attrs_dict.get("name", ""),
                "type": attrs_dict.get("type", "text"),
                "value": attrs_dict.get("value", ""),
            }
            if inp["name"]:
                self._current_form["inputs"].append(inp)

    def handle_endtag(self, tag: str) -> None:
        if tag == "form" and self._current_form is not None:
            if self._current_form.get("inputs"):
                self.forms.append(self._current_form)
            self._current_form = None


class WebCrawler:
    """
    Multi-threaded web crawler using ThreadPoolExecutor.

    Crawls a target URL up to `max_depth` levels deep, extracting links and
    forms from each page. Uses ThreadPoolExecutor for concurrent HTTP requests
    while respecting a configurable rate limit.
    """

    def __init__(
        self,
        max_depth: int = 2,
        max_threads: int = 5,
        rate_limit: float = 0.3,
    ):
        self.max_depth = min(max(max_depth, 1), 3)
        self.max_threads = min(max(max_threads, 1), 10)
        self.rate_limit = max(rate_limit, 0.1)
        self.visited: Set[str] = set()
        self._target_netloc: str = ""
        self.headers: Dict[str, str] = {
            "User-Agent": "AstraNet Vulnerability Scanner / 1.0 (Python stdlib)"
        }
        self.cookies: Dict[str, str] = {}

    def _is_same_domain(self, url: str) -> bool:
        """Check if URL belongs to the same domain as the target."""
        try:
            return urlparse(url).netloc == self._target_netloc
        except Exception:
            return False

    def _normalize_url(self, url: str) -> str:
        """Remove fragments and trailing slashes for deduplication."""
        parsed = urlparse(url)
        # Remove fragment and normalize
        normalized = parsed._replace(fragment="")
        result = normalized.geturl().rstrip("/")
        return result

    def _fetch(self, url: str) -> Optional[CrawledPage]:
        """Fetch a single URL using stdlib urllib."""
        import urllib.request
        import urllib.error

        time.sleep(self.rate_limit)  # Rate limiting

        try:
            req_headers = {
                "Accept": "text/html,application/xhtml+xml,application/json",
            }
            req_headers.update(self.headers)
            
            if self.cookies:
                cookie_str = "; ".join([f"{k}={v}" for k, v in self.cookies.items()])
                req_headers["Cookie"] = cookie_str

            req = urllib.request.Request(url, headers=req_headers)
            with urllib.request.urlopen(req, timeout=10) as response:
                html = response.read().decode("utf-8", errors="ignore")
                headers = {k.lower(): v for k, v in response.getheaders()}
                return CrawledPage(
                    url=url,
                    html=html,
                    status_code=response.getcode() or 0,
                    headers=headers,
                )
        except urllib.error.HTTPError as e:
            print(f"[Crawler] HTTP {e.code} for {url}", file=sys.stderr)
            return None
        except urllib.error.URLError as e:
            print(f"[Crawler] URL error for {url}: {e.reason}", file=sys.stderr)
            return None
        except Exception as e:
            print(f"[Crawler] Error fetching {url}: {e}", file=sys.stderr)
            return None

    def _extract_data(self, page: CrawledPage) -> None:
        """Extract links and forms from the page HTML."""
        parser = _LinkFormParser()
        try:
            parser.feed(page.html)
        except Exception:
            return

        # Process links
        base_url = page.url
        for href in parser.links:
            try:
                if href.startswith(("javascript:", "mailto:", "tel:", "#")):
                    continue
                full_url = urljoin(base_url, href)
                full_url = self._normalize_url(full_url)
                if self._is_same_domain(full_url):
                    page.links.append(full_url)
            except Exception:
                continue

        page.links = list(set(page.links))

        # Process forms
        for form_dict in parser.forms:
            action = form_dict.get("action", "")
            if action:
                action = urljoin(base_url, action)
            else:
                action = base_url

            page.forms.append(FormData(
                action=action,
                method=form_dict.get("method", "get"),
                inputs=form_dict.get("inputs", []),
            ))

    def crawl(self, start_url: str) -> List[CrawledPage]:
        """
        Crawl starting from start_url up to max_depth levels.
        Uses ThreadPoolExecutor for concurrent fetching at each depth level.
        Returns a list of CrawledPage objects.
        """
        self._target_netloc = urlparse(start_url).netloc
        start_url = self._normalize_url(start_url)

        results: List[CrawledPage] = []
        current_level = [start_url]

        for depth in range(self.max_depth + 1):
            # Filter out already-visited URLs
            urls_to_fetch = [u for u in current_level if u not in self.visited]
            if not urls_to_fetch:
                break

            # Cap URLs per level to prevent explosion
            urls_to_fetch = urls_to_fetch[:30]
            next_level: List[str] = []

            with ThreadPoolExecutor(max_workers=self.max_threads) as executor:
                future_to_url = {
                    executor.submit(self._fetch, url): url
                    for url in urls_to_fetch
                }

                for future in as_completed(future_to_url):
                    url = future_to_url[future]
                    self.visited.add(url)

                    try:
                        page = future.result()
                        if page is None:
                            continue

                        self._extract_data(page)
                        results.append(page)

                        # Collect links for next depth level
                        if depth < self.max_depth:
                            for link in page.links:
                                if link not in self.visited:
                                    next_level.append(link)
                    except Exception as e:
                        print(f"[Crawler] Error processing {url}: {e}", file=sys.stderr)

            current_level = list(set(next_level))

        return results