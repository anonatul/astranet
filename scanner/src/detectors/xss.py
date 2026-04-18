"""XSS Detector"""

import re
from typing import List


PAYLOADS = [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "<svg onload=alert(1)>",
    "javascript:alert(1)",
    "<body onload=alert(1)>",
    "<iframe src=javascript:alert(1)>",
    "<input onfocus=alert(1) autofocus>",
    "<select onfocus=alert(1) autofocus>",
    "<textarea onfocus=alert(1) autofocus>",
    "<keygen onfocus=alert(1) autofocus>",
]


class XSSDetector:
    def __init__(self):
        self.payloads = PAYLOADS
        self.tag_pattern = re.compile(r"<script>|<iframe>|<svg>|<img|<body|<input", re.IGNORECASE)
        self.event_pattern = re.compile(r"on\w+\s*=", re.IGNORECASE)

    def _check_reflection(self, response: str, payload: str) -> dict | None:
        if payload in response:
            if payload.startswith("<"):
                return {
                    "type": "Reflected XSS",
                    "severity": "high",
                    "description": f"XSS payload reflected without encoding",
                }
        return None

    def _check_stored(self, url: str, payload: str) -> dict | None:
        return {
            "type": "Stored XSS",
            "severity": "critical",
            "description": f"XSS payload may be stored",
        }

    def detect(self, url: str, form: dict) -> List[dict]:
        vulnerabilities = []
        
        if form.get("method") != "post":
            return vulnerabilities
        
        import requests
        
        for payload in self.payloads[:3]:
            try:
                data = {}
                for inp in form.get("inputs", []):
                    if inp.get("type") in ["text", "email", "password", "search"]:
                        data[inp["name"]] = payload
                    elif inp.get("type") == "hidden":
                        data[inp["name"]] = inp.get("value", "")
                    elif not inp.get("type") or inp.get("type") == "text":
                        data[inp["name"]] = payload
                
                if not data:
                    continue
                
                action = form.get("action", url)
                response = requests.post(action, data=data, timeout=5)
                
                vuln = self._check_reflection(response.text, payload)
                if vuln:
                    vulnerabilities.append(vuln)
                    break
                    
            except requests.RequestException:
                continue
        
        return vulnerabilities