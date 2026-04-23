"""AstraNet Vulnerability Detectors"""

from detectors.sqli import SQLiDetector
from detectors.xss import XSSDetector
from detectors.csrf import CSRFDetector
from detectors.headers import HeadersDetector

__all__ = ["SQLiDetector", "XSSDetector", "CSRFDetector", "HeadersDetector"]