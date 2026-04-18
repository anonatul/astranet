"""Web Crawler with ThreadPoolExecutor"""

import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from queue import Queue
from typing import List, Set
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup


@dataclass
class CrawledPage:
    url: str
    forms: List[dict]
    links: List[str]


class WebCrawler:
    def __init__(self, max_depth: int = 2, max_threads: int = 5, rate_limit: float = 1.0):
        self.max_depth = max_depth
        self.max_threads = min(max(max_threads, 1), 10)
        self.rate_limit = rate_limit
        self.visited: Set[str] = set()
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": "AstraNet-Scanner/1.0 (Educational Security Tool)"
        })

    def _rate_limit(self) -> None:
        time.sleep(self.rate_limit)

    def _extract_forms(self, html: str, url: str) -> List[dict]:
        forms = []
        soup = BeautifulSoup(html, "lxml")
        
        for form in soup.find_all("form"):
            form_data = {
                "action": form.get("action", ""),
                "method": form.get("method", "get").lower(),
                "inputs": [],
            }
            
            if form_data["action"]:
                form_data["action"] = urljoin(url, form_data["action"])
            
            for inp in form.find_all(["input", "textarea", "select"]):
                input_data = {
                    "name": inp.get("name", ""),
                    "type": inp.get("type", "text"),
                    "value": inp.get("value", ""),
                }
                if input_data["name"]:
                    form_data["inputs"].append(input_data)
            
            if form_data["inputs"]:
                forms.append(form_data)
        
        return forms

    def _extract_links(self, html: str, base_url: str) -> List[str]:
        links = []
        soup = BeautifulSoup(html, "lxml")
        
        for a in soup.find_all("a", href=True):
            href = a["href"]
            full_url = urljoin(base_url, href)
            
            if urlparse(full_url).netloc == urlparse(base_url).netloc:
                links.append(full_url)
        
        return list(set(links))

    def _fetch(self, url: str) -> dict | None:
        try:
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            return {
                "url": url,
                "html": response.text,
                "status": response.status_code,
            }
        except requests.RequestException as e:
            print(f"Error fetching {url}: {e}", file=__import__("sys").stderr)
            return None

    def crawl(self, start_url: str) -> List[CrawledPage]:
        results: List[CrawledPage] = []
        url_queue = Queue()
        url_queue.put((start_url, 0))
        
        while not url_queue.empty():
            url, depth = url_queue.get()
            
            if depth > self.max_depth or url in self.visited:
                continue
            
            self.visited.add(url)
            self._rate_limit()
            
            result = self._fetch(url)
            if not result:
                continue
            
            page = CrawledPage(
                url=result["url"],
                forms=self._extract_forms(result["html"], result["url"]),
                links=self._extract_links(result["html"], result["url"]),
            )
            results.append(page)
            
            if depth < self.max_depth:
                for link in page.links[:20]:
                    if link not in self.visited:
                        url_queue.put((link, depth + 1))
        
        return results