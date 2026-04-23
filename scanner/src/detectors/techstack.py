"""
Technology Stack Detector

Detects technologies used by the target website:
- Frontend: React, Vue, Angular, jQuery, Bootstrap, Tailwind, etc.
- Backend: Express, Django, Laravel, Rails, ASP.NET, etc.
- CMS: WordPress, Drupal, Shopify, etc.
- Server: Nginx, Apache, IIS, etc.
- CDN: Cloudflare, Akamai, AWS CloudFront, etc.
"""

import re
from typing import List, Dict, Any, Optional
from scanner.crawler import CrawledPage


TECH_PATTERNS = {
    # Frontend Frameworks
    "React": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"react\.production\.min\.js",
            r"react\.development\.js",
            r"babel\.min\.js.*react",
        ],
        "html_patterns": [
            r"<div[^>]+data-reactroot",
            r"__REACT_ERROR_BOUNDARY__",
            r"react-root",
        ],
    },
    "Vue.js": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"vue[_\-.]?production\.min\.js",
            r"vue[_\-.]?development\.js",
            r"/vue@\d+\.\d+",
        ],
        "html_patterns": [
            r"data-vue-app",
            r"v-bind=.*:",
            r"v-if=",
            r"v-for=",
        ],
    },
    "Angular": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"angular[_\-.]?production\.min\.js",
            r"angular[_\-.]?core\.js",
            r"/@angular/core@",
        ],
        "html_patterns": [
            r"ng-version",
            r"ng-app",
            r"angular\.bootstrap",
        ],
    },
    "jQuery": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"jquery[-\.]?\d+\.\d+\.\d+\.min\.js",
            r"jquery[-\.]?\d+\.\d+\.\d+\.js",
        ],
        "html_patterns": [
            r"jquery",
            r"\$\.fn\.jquery",
        ],
    },
    "Bootstrap": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"bootstrap[_\-.]?\d+\.\d+\.min\.js",
            r"bootstrap[_\-.]?\d+\.\d+\.js",
            r"bootstrap[_\-.]?\d+\.\d+\.min\.css",
        ],
        "html_patterns": [
            r"class=.*btn[-\s_]default",
            r"class=.*container[-\s_]fluid",
            r"class=.*row",
            r"class=.*navbar",
        ],
    },
    "Tailwind CSS": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"tailwindcss",
            r"tailwind\.min\.css",
        ],
        "html_patterns": [
            r"class=.*tw-",
            r"class=.*flex.*justify",
            r"class=.*p-\d+",
        ],
    },
    "Svelte": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"svelte[_\-.]?production\.min\.js",
            r"svelte\.js",
        ],
        "html_patterns": [
            r"data-svelte",
        ],
    },
    # Backend Frameworks
    "Express": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["x-powered-by"],
        "header_values": ["express"],
    },
    "Django": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["x-generator", "server"],
        "header_values": ["django"],
    },
    "Laravel": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["x-powered-by", "server"],
        "header_values": ["laravel"],
    },
    "Ruby on Rails": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["x-runtime", "x-rails-version"],
        "header_values": ["ruby"],
    },
    "ASP.NET": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["x-aspnet-version", "x-aspnetmvc-version"],
        "header_values": ["asp.net", "aspnet"],
    },
    "Flask": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["werkzeug"],
    },
    "Spring": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["spring"],
    },
    "FastAPI": {
        "category": "Backend",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["uvicorn"],
    },
    # CMS
    "WordPress": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"/wp-includes/",
            r"/wp-content/",
            r"/wp-admin/",
        ],
        "html_patterns": [
            r"wp-content",
            r"wp-includes",
            r"class=.*wp-",
            r"name=.*comment",
            r"id=.*comment",
        ],
        "headers": ["x-powered-by"],
        "header_values": ["wordpress"],
    },
    "Drupal": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"/modules/drupal/",
            r"/sites/default/",
        ],
        "html_patterns": [
            r"drupal[_\-]settings",
            r"Drupal\.settings",
            r"class=.*drupal-",
        ],
        "headers": ["x-generator"],
        "header_values": ["drupal"],
    },
    "Shopify": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["x-shopify-shop-api-call-limit"],
        "header_values": ["shopify"],
    },
    "Joomla": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"/media/jui/",
        ],
        "html_patterns": [
            r"jui",
            r"joomla",
        ],
        "headers": ["x-generator"],
        "header_values": ["joomla"],
    },
    "Wix": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [
            r"wixui",
            r"wixapps",
        ],
        "headers": ["x-wix"],
        "header_values": ["wix"],
    },
    # Web Servers
    "Nginx": {
        "category": "Server",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["nginx"],
    },
    "Apache": {
        "category": "Server",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["apache"],
    },
    "IIS": {
        "category": "Server",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["microsoft-iis", "iis"],
    },
    "LiteSpeed": {
        "category": "Server",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server"],
        "header_values": ["litespeed"],
    },
    # CDN / Infrastructure
    "Cloudflare": {
        "category": "CDN",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server", "cf-ray"],
        "header_values": ["cloudflare"],
    },
    "AWS CloudFront": {
        "category": "CDN",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server", "x-amz-cf-id"],
        "header_values": ["cloudfront"],
    },
    "Akamai": {
        "category": "CDN",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server", "x-akamai-transformed"],
        "header_values": ["akamai"],
    },
    "Fastly": {
        "category": "CDN",
        "confidence": "high",
        "patterns": [],
        "html_patterns": [],
        "headers": ["server", "x-served-by"],
        "header_values": ["fastly"],
    },
    "Google Tag Manager": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"gtm\.js",
            r"googletagmanager",
        ],
        "html_patterns": [
            r"gtm\.start",
            r"googletagmanager",
        ],
    },
}


class TechStackDetector:
    """Detects technology stack used by target website."""

    _INTERNAL_PATTERNS = (
        "localhost", "127.", "10.", "192.168.", "172.16.", "172.17.",
        "172.18.", "172.19.", "172.20.", "172.21.", "172.22.", "172.23.",
        "172.24.", "172.25.", "172.26.", "172.27.", "172.28.", "172.29.",
        "172.30.", "172.31.", "0.0.0.0", "[::1]",
    )

    def __init__(self):
        self._checked_domains: set = set()
        self._compile_patterns()

    def _compile_patterns(self) -> None:
        """Pre-compile regex patterns for performance."""
        for tech_name, config in TECH_PATTERNS.items():
            if "patterns" in config:
                config["_compiled_patterns"] = [
                    re.compile(p, re.IGNORECASE) for p in config["patterns"]
                ]
            if "html_patterns" in config:
                config["_compiled_html"] = [
                    re.compile(p, re.IGNORECASE) for p in config["html_patterns"]
                ]

    def _is_internal(self, hostname: str) -> bool:
        """Check if hostname is internal/development."""
        hostname_lower = hostname.lower()
        return any(hostname_lower.startswith(p) for p in self._INTERNAL_PATTERNS)

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        """Detect technologies from page HTML and headers."""
        from urllib.parse import urlparse
        technologies: List[Dict[str, Any]] = []

        parsed = urlparse(page.url)
        domain = parsed.netloc

        if domain in self._checked_domains:
            return technologies
        self._checked_domains.add(domain)

        if self._is_internal(parsed.hostname or ""):
            return technologies

        for tech_name, config in TECH_PATTERNS.items():
            confidence = self._check_tech(tech_name, page)
            if confidence:
                technologies.append({
                    "type": "Technology",
                    "name": tech_name,
                    "category": config["category"],
                    "severity": "info",
                    "confidence": confidence,
                    "url": page.url,
                })

        return technologies

    def _check_tech(self, tech_name: str, page: CrawledPage) -> Optional[str]:
        """Check if a specific technology is present."""
        config = TECH_PATTERNS[tech_name]

        if "_compiled_patterns" in config:
            for pattern in config["_compiled_patterns"]:
                if pattern.search(page.html):
                    return config["confidence"]

        if "_compiled_html" in config:
            for pattern in config["_compiled_html"]:
                if pattern.search(page.html):
                    return config["confidence"]

        if page.headers:
            response_headers = {k.lower(): v for k, v in page.headers.items()}
            if "headers" in config:
                for header_name in config["headers"]:
                    header_lower = header_name.lower()
                    if header_lower in response_headers:
                        header_value = response_headers[header_lower].lower()
                        if "header_values" in config:
                            for expected in config["header_values"]:
                                if expected.lower() in header_value:
                                    return config["confidence"]
                        else:
                            return config["confidence"]

        return None