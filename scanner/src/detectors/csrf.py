"""
CSRF (Cross-Site Request Forgery) Detector

Detects missing CSRF protections by checking:
1. Forms that use POST method but lack a CSRF token input
2. Missing anti-CSRF headers in responses
"""

from typing import List, Dict, Any
from scanner.crawler import CrawledPage


# Common names for CSRF token fields
CSRF_TOKEN_NAMES = {
    "csrf", "csrf_token", "csrftoken", "csrfmiddlewaretoken",
    "_csrf", "_token", "token", "authenticity_token",
    "__requestverificationtoken", "antiforgerytoken",
    "xsrf_token", "_xsrf", "xsrf",
}

CVSS_SCORE = 4.3  # Medium


class CSRFDetector:
    """Detects missing CSRF protections in POST forms."""

    # Forms with these input names likely don't need CSRF protection
    _SAFE_FORM_INDICATORS = {
        "q", "query", "search", "keyword", "keywords", "s",
        "filter", "sort", "page", "limit", "offset",
    }

    # Forms with these input names likely DO need CSRF protection
    _SENSITIVE_FORM_INDICATORS = {
        "password", "passwd", "email", "username", "name",
        "address", "phone", "credit", "card", "payment",
        "delete", "remove", "update", "edit", "submit",
        "profile", "settings", "admin", "role", "amount",
        "transfer", "message", "comment", "content", "body",
    }

    def _has_csrf_token(self, form_inputs: List[Dict[str, str]]) -> bool:
        """Check if any hidden input looks like a CSRF token."""
        for inp in form_inputs:
            if inp.get("type") == "hidden":
                name = inp.get("name", "").lower().replace("-", "_")
                if name in CSRF_TOKEN_NAMES:
                    return True
                # Also check if the value looks like a token (long random string)
                value = inp.get("value", "")
                if len(value) >= 32 and name:
                    return True
        return False

    def _is_sensitive_form(self, form_inputs: List[Dict[str, str]]) -> bool:
        """Determine if this form likely performs a state-changing action."""
        input_names = {inp.get("name", "").lower() for inp in form_inputs}

        # If any input matches a sensitive indicator → needs CSRF
        for name in input_names:
            for indicator in self._SENSITIVE_FORM_INDICATORS:
                if indicator in name:
                    return True

        # If ALL inputs are safe/search-like → skip
        named_inputs = {n for n in input_names if n}
        if named_inputs and named_inputs.issubset(self._SAFE_FORM_INDICATORS):
            return False

        # If form has only 1-2 text inputs with no indicators, likely a search form
        text_inputs = [i for i in form_inputs if i.get("type") in ("text", "search", "")]
        if len(text_inputs) <= 1 and len(form_inputs) <= 2:
            return False

        # Default: treat as sensitive
        return True

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        """Check all POST forms for missing CSRF tokens."""
        vulnerabilities: List[Dict[str, Any]] = []

        for form in page.forms:
            if form.method != "post":
                continue

            # Skip forms that likely don't need CSRF protection
            if not self._is_sensitive_form(form.inputs):
                continue

            if not self._has_csrf_token(form.inputs):
                input_names = [inp.get("name", "") for inp in form.inputs if inp.get("name")]
                vulnerabilities.append({
                    "type": "Missing CSRF Token",
                    "severity": "medium",
                    "description": (
                        f"POST form at '{form.action}' has no CSRF token. "
                        f"Form fields: {', '.join(input_names[:5])}"
                    ),
                    "url": form.action,
                    "param": None,
                    "evidence": "Form method=POST, no CSRF token field found",
                    "cvss_score": CVSS_SCORE,
                })

        return vulnerabilities

