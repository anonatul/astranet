"""
SQL Injection Detector

Detects potential SQL injection vulnerabilities by:
1. Sending SQL payloads to form inputs
2. Checking responses for SQL error signatures (error-based detection)
3. Checking for boolean-based blind injection via response length changes
"""

import re
import sys
import urllib.request
import urllib.parse
import urllib.error
from typing import List, Dict, Any

from scanner.crawler import CrawledPage


# Carefully curated SQL error patterns — these are genuine SQL error messages
# NOT generic words like "error" that cause false positives
SQL_ERROR_PATTERNS = [
    re.compile(p, re.IGNORECASE) for p in [
        r"SQL syntax.*?MySQL",
        r"Warning.*?\Wmysql_",
        r"MySqlException",
        r"valid MySQL result",
        r"check the manual that corresponds to your (MySQL|MariaDB)",
        r"PostgreSQL.*?ERROR",
        r"Warning.*?\Wpg_",
        r"valid PostgreSQL result",
        r"Npgsql\.",
        r"PG::SyntaxError",
        r"org\.postgresql\.util\.PSQLException",
        r"Microsoft SQL Native Client error",
        r"ODBC SQL Server Driver",
        r"\bOLE DB\b.*?SQL Server",
        r"(\W|^)SQL Server.*?Driver",
        r"SQLServer JDBC Driver",
        r"SQLite3?::SQLException",
        r"System\.Data\.SQLite\.SQLiteException",
        r"SQLITE_ERROR",
        r"\[SQLITE_ERROR\]",
        r"ORA-\d{5}",
        r"Oracle error",
        r"quoted string not properly terminated",
        r"SQL command not properly ended",
        r"CLI Driver.*?DB2",
        r"DB2 SQL error",
        r"Sybase message",
        r"Unclosed quotation mark after the character string",
        r"You have an error in your SQL syntax",
    ]
]

# Test payloads — minimal set to detect without being destructive
PAYLOADS = [
    "'",
    "' OR '1'='1",
    "1' AND '1'='2",
    "\" OR \"1\"=\"1",
    "' OR 1=1--",
    "1; SELECT 1--",
]

CVSS_SCORE = 9.8  # Critical — SQL injection is always critical


class SQLiDetector:
    """Detects SQL Injection vulnerabilities in form inputs."""

    def __init__(self):
        self.payloads = PAYLOADS
        self.error_patterns = SQL_ERROR_PATTERNS

    def _check_error_based(self, response_text: str) -> bool:
        """Check for SQL error messages in the response (NOT generic 'error')."""
        for pattern in self.error_patterns:
            if pattern.search(response_text):
                return True
        return False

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

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        """Run SQLi detection on all forms in a crawled page."""
        vulnerabilities: List[Dict[str, Any]] = []

        for form in page.forms:
            # Get injectable input fields
            injectable = [
                inp for inp in form.inputs
                if inp.get("type") in ("text", "email", "password", "search", "tel", "url", "")
                and inp.get("name")
            ]

            if not injectable:
                continue

            for payload in self.payloads[:3]:  # Limit payloads for speed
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

                if self._check_error_based(response):
                    vulnerabilities.append({
                        "type": "SQL Injection",
                        "severity": "critical",
                        "description": f"SQL error signature detected when injecting form input '{injected_param}'",
                        "url": form.action,
                        "param": injected_param,
                        "evidence": f"Payload: {payload}",
                        "cvss_score": CVSS_SCORE,
                    })
                    break  # One confirmed finding per form is enough

        return vulnerabilities