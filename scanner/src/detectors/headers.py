"""
Security Headers Detector

Detects missing or misconfigured HTTP security headers:
- X-Frame-Options (clickjacking)
- X-Content-Type-Options (MIME sniffing)
- Strict-Transport-Security (HSTS)
- Content-Security-Policy (CSP)
- X-XSS-Protection (legacy browser XSS filter)
- Referrer-Policy
- Permissions-Policy
"""

from typing import List, Dict, Any
from scanner.crawler import CrawledPage


# Headers to check and their security implications
SECURITY_HEADERS = {
    "x-frame-options": {
        "severity": "medium",
        "description": "Missing X-Frame-Options header — page may be vulnerable to clickjacking attacks",
        "cvss_score": 4.3,
    },
    "x-content-type-options": {
        "severity": "low",
        "description": "Missing X-Content-Type-Options header — browser may MIME-sniff responses",
        "cvss_score": 3.1,
    },
    "strict-transport-security": {
        "severity": "medium",
        "description": "Missing Strict-Transport-Security (HSTS) header — connections may be downgraded to HTTP",
        "cvss_score": 5.3,
    },
    "content-security-policy": {
        "severity": "medium",
        "description": "Missing Content-Security-Policy header — no protection against inline script injection",
        "cvss_score": 5.0,
    },
    "x-xss-protection": {
        "severity": "low",
        "description": "Missing X-XSS-Protection header — legacy browsers lack XSS filter",
        "cvss_score": 2.0,
    },
    "referrer-policy": {
        "severity": "low",
        "description": "Missing Referrer-Policy header — sensitive URLs may leak in referrer headers",
        "cvss_score": 3.1,
    },
    "permissions-policy": {
        "severity": "info",
        "description": "Missing Permissions-Policy header — browser features not restricted",
        "cvss_score": 0.0,
    },
}


class HeadersDetector:
    """Detects missing HTTP security headers."""

    # Private/internal IP patterns — reduce noise for dev environments
    _INTERNAL_PATTERNS = (
        "localhost", "127.", "10.", "192.168.", "172.16.", "172.17.",
        "172.18.", "172.19.", "172.20.", "172.21.", "172.22.", "172.23.",
        "172.24.", "172.25.", "172.26.", "172.27.", "172.28.", "172.29.",
        "172.30.", "172.31.", "0.0.0.0", "[::1]",
    )

    def __init__(self):
        self._checked_domains: set = set()

    def _is_internal(self, hostname: str) -> bool:
        """Check if hostname is an internal/development address."""
        hostname_lower = hostname.lower()
        return any(hostname_lower.startswith(p) for p in self._INTERNAL_PATTERNS)

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        """
        Check the page's response headers for missing security headers.
        Only reports once per domain to avoid duplicate findings.
        Downgrades severity for internal/development targets.
        """
        vulnerabilities: List[Dict[str, Any]] = []

        from urllib.parse import urlparse
        parsed = urlparse(page.url)
        domain = parsed.netloc
        is_https = parsed.scheme == "https"
        is_internal = self._is_internal(parsed.hostname or "")

        # Only check headers on the first page of each domain
        if domain in self._checked_domains:
            return vulnerabilities
        self._checked_domains.add(domain)

        if not page.headers:
            return vulnerabilities

        response_headers = {k.lower(): v for k, v in page.headers.items()}

        for header_name, config in SECURITY_HEADERS.items():
            # HSTS only applies to HTTPS sites
            if header_name == "strict-transport-security" and not is_https:
                continue

            if header_name not in response_headers:
                # Downgrade severity for internal/dev targets
                severity = "info" if is_internal else config["severity"]
                cvss = 0.0 if is_internal else config["cvss_score"]

                vulnerabilities.append({
                    "type": "Missing Security Header",
                    "severity": severity,
                    "description": config["description"],
                    "url": page.url,
                    "param": header_name,
                    "evidence": f"Header '{header_name}' not found in response",
                    "cvss_score": cvss,
                })

        return vulnerabilities

