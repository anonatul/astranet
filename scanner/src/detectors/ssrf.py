import urllib.parse
import time
from typing import Dict, List, Any
from scanner.crawler import CrawledPage

class SSRFDetector:
    """
    Detects Server-Side Request Forgery by injecting blind tracking endpoints
    into URL parameters and checking for delay-based timing (or conceptually
    can rely on interactsh like OOB callbacks, but staying within stdlib we use timing or basic loopback logic).
    """

    # Using local network payloads for a basic check, or time-delayed responses.
    # More advanced scanners use an external DNS service.
    PAYLOADS = [
        "http://localhost",
        "http://127.0.0.1",
        "http://169.254.169.254/latest/meta-data/"
    ]

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        vulnerabilities = []
        parsed = urllib.parse.urlparse(page.url)
        params = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)

        if not params:
            return vulnerabilities

        import urllib.request
        import urllib.error

        for key, value in params:
            for payload in self.PAYLOADS:
                new_params = [(k, payload if k == key else v) for k, v in params]
                new_query = urllib.parse.urlencode(new_params)
                test_url = urllib.parse.urlunparse(parsed._replace(query=new_query))

                start_time = time.time()
                try:
                    req = urllib.request.Request(test_url, headers={"User-Agent": "AstraNet SSRFDetector"})
                    with urllib.request.urlopen(req, timeout=5) as response:
                        html = response.read().decode("utf-8", errors="ignore")
                        status = response.getcode()
                except urllib.error.HTTPError as e:
                    status = e.code
                except Exception:
                    status = 0
                elapsed = time.time() - start_time

                # Very naive heuristic: If the server returns 200 for our internal IP payload 
                # AND it originally wasn't (which we assume by the premise of scanning external apps), it might be SSRF fetching our local endpoint.
                if status == 200 and ("compute.amazonaws.com" in html or "ami-id" in html):
                     vulnerabilities.append({
                        "type": "Server-Side Request Forgery",
                        "severity": "critical",
                        "description": "AWS Metadata endpoint reachable.",
                        "url": test_url,
                        "param": key,
                        "evidence": payload,
                        "cvss_score": 9.8,
                    })

                # Example heuristic: the parameter reflected the payload's hostname response (like the default localhost page)
                elif status == 200 and ("It works!" in html or "Welcome to nginx" in html or "IIS Windows Server" in html):
                    vulnerabilities.append({
                        "type": "Server-Side Request Forgery",
                        "severity": "critical",
                        "description": "Potential SSRF found: parameter accepts internal loopback address.",
                        "url": test_url,
                        "param": key,
                        "evidence": payload,
                        "cvss_score": 9.0,
                    })

        return vulnerabilities
