"""
XSS (Cross-Site Scripting) Detector

Detects reflected XSS by:
1. Injecting XSS payloads into form inputs
2. Checking if the payload is reflected unencoded in the response
"""

import sys
import urllib.request
import urllib.parse
import urllib.error
from typing import List, Dict, Any

from scanner.crawler import CrawledPage


# Payloads designed to detect reflection without causing harm
PAYLOADS = [
    "<script>alert('XSS')</script>",
    "<img src=x onerror=alert(1)>",
    "<svg onload=alert(1)>",
    '"><script>alert(1)</script>',
    "'-alert(1)-'",
    "<input onfocus=alert(1) autofocus>",
]

# Unique canary strings to detect reflection without ambiguity
CANARY = "astranet7x3k9"
CANARY_PAYLOADS = [
    f"<script>{CANARY}</script>",
    f"<img src=x onerror={CANARY}>",
    f'"><svg onload={CANARY}>',
]

CVSS_REFLECTED = 6.1   # Medium — Reflected XSS
CVSS_STORED = 9.0       # Critical — Stored XSS (if detected)


class XSSDetector:
    """Detects reflected XSS vulnerabilities in form inputs."""

    def __init__(self):
        self.payloads = CANARY_PAYLOADS
        self.canary = CANARY

    def _submit_form(self, action: str, data: Dict[str, str], method: str) -> str:
        """Submit form data and return response text."""
        try:
            if method == "post":
                encoded = urllib.parse.urlencode(data).encode("utf-8")
                req = urllib.request.Request(action, data=encoded, headers={
                    "User-Agent": "AstraNet-Scanner/1.0",
                    "Content-Type": "application/x-www-form-urlencoded",
                })
            else:
                query = urllib.parse.urlencode(data)
                url = f"{action}?{query}" if "?" not in action else f"{action}&{query}"
                req = urllib.request.Request(url, headers={
                    "User-Agent": "AstraNet-Scanner/1.0",
                })

            with urllib.request.urlopen(req, timeout=8) as resp:
                return resp.read().decode("utf-8", errors="ignore")
        except urllib.error.HTTPError as e:
            try:
                return e.read().decode("utf-8", errors="ignore")
            except Exception:
                return ""
        except Exception:
            return ""

    def _check_reflection(self, response: str, payload: str) -> bool:
        """Check if XSS payload is reflected unencoded in response."""
        # The canary must appear inside an HTML tag context (not entity-encoded)
        if payload in response:
            # Verify it's not inside an HTML comment or encoded
            encoded_variants = [
                payload.replace("<", "&lt;").replace(">", "&gt;"),
                payload.replace("<", "&#60;").replace(">", "&#62;"),
                payload.replace("<", "\\u003c").replace(">", "\\u003e"),
            ]
            # If the exact payload is present but none of the encoded versions
            # match at the same position, it's reflected raw
            for encoded in encoded_variants:
                if encoded in response and payload not in response.replace(encoded, ""):
                    return False
            return True
        return False

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        """Run XSS detection on all forms in a crawled page."""
        vulnerabilities: List[Dict[str, Any]] = []

        for form in page.forms:
            injectable = [
                inp for inp in form.inputs
                if inp.get("type") in ("text", "email", "search", "tel", "url", "")
                and inp.get("name")
            ]

            if not injectable:
                continue

            for payload in self.payloads:
                data: Dict[str, str] = {}
                injected_param = ""

                for inp in form.inputs:
                    if inp in injectable:
                        data[inp["name"]] = payload
                        injected_param = inp["name"]
                    elif inp.get("type") == "hidden":
                        data[inp["name"]] = inp.get("value", "")
                    else:
                        data[inp["name"]] = inp.get("value", "test")

                if not data:
                    continue

                response = self._submit_form(form.action, data, form.method)

                if self._check_reflection(response, payload):
                    vulnerabilities.append({
                        "type": "Reflected XSS",
                        "severity": "high",
                        "description": (
                            f"XSS payload reflected without encoding in "
                            f"form input '{injected_param}'"
                        ),
                        "url": form.action,
                        "param": injected_param,
                        "evidence": f"Payload reflected: {payload[:60]}",
                        "cvss_score": CVSS_REFLECTED,
                    })
                    break  # One confirmed finding per form

        return vulnerabilities