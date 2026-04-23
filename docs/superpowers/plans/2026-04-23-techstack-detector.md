# TechStack Detector Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add technology stack detection (Wappalyzer-style) to identify frontend frameworks, backend servers, CMS, and infrastructure used by scanned websites.

**Architecture:** New detector using heuristic-based pattern matching. Scans page HTML and response headers for technology fingerprints. Runs alongside existing detectors during vulnerability scan phase. Outputs to a new "technologies" field in scan results.

**Tech Stack:** Python stdlib only (same as existing detectors)

---

## Task 1: Create TechStack Detector

**Files:**
- Create: `scanner/src/detectors/techstack.py`

- [ ] **Step 1: Create detector file**

```python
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
            r"wp-content.*react",
        ],
        "html_patterns": [
            r"<div[^>]*data-reactroot",
            r"__REACT_ERROR_BOUNDARY__",
        ],
    },
    "Vue.js": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"vue(?:\.\w+)?\.production\.min\.js",
            r"vue(?:\.\w+)?\.development\.js",
        ],
        "html_patterns": [
            r":data-[a-z-]+=\"[^\"]*\"",
            r"v-(?:if|for|model|bind|on)=",
        ],
    },
    "Angular": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"angular(?:\.\w+)?\.js",
            r"@angular(?:\.\w+)?\.umd\.js",
        ],
        "html_patterns": [
            r"ng-\w+(?:-[\w-]+)?=",
        ],
    },
    "jQuery": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"jquery[-\.](\d+\.)+\.min\.js",
        ],
    },
    "Bootstrap": {
        "category": "Frontend",
        "confidence": "high",
        "patterns": [
            r"bootstrap(?:\.\w+)?\.min\.css",
            r"bootstrap(?:\.\w+)?\.min\.js",
        ],
    },
    "Tailwind CSS": {
        "category": "Frontend",
        "confidence": "medium",
        "patterns": [
            r"tailwindcss",
            r"tailwind\.min\.css",
        ],
    },
    # Backend Frameworks
    "Express": {
        "category": "Backend",
        "confidence": "high",
        "headers": ["X-Powered-By"],
        "header_values": ["Express"],
    },
    "Django": {
        "category": "Backend",
        "confidence": "high",
        "headers": ["X-Frame-Options", "Set-Cookie"],
        "header_values": ["expires"],
    },
    "Laravel": {
        "category": "Backend",
        "confidence": "high",
        "headers": ["X-Powered-By"],
        "header_values": ["Laravel"],
    },
    "Ruby on Rails": {
        "category": "Backend",
        "confidence": "medium",
        "headers": ["X-Runtime"],
    },
    "ASP.NET": {
        "category": "Backend",
        "confidence": "high",
        "headers": ["X-Powered-By"],
        "header_values": ["ASP.NET"],
    },
    "Flask": {
        "category": "Backend",
        "confidence": "medium",
        "headers": ["Server"],
        "header_values": ["Werkzeug"],
    },
    # CMS
    "WordPress": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"wp-content",
            r"wp-includes",
            r"/wp-admin/",
            r"wordpress",
        ],
    },
    "Drupal": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"drupal",
            r"/sites/default/",
        ],
    },
    "Shopify": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"shopify",
            r"cdn\.shopify\.com",
        ],
    },
    "Joomla": {
        "category": "CMS",
        "confidence": "high",
        "patterns": [
            r"/joomla/",
            r"option=com_",
        ],
    },
    # Servers
    "Nginx": {
        "category": "Server",
        "confidence": "high",
        "headers": ["Server"],
        "header_values": ["nginx"],
    },
    "Apache": {
        "category": "Server",
        "confidence": "high",
        "headers": ["Server"],
        "header_values": ["Apache"],
    },
    "IIS": {
        "category": "Server",
        "confidence": "high",
        "headers": ["Server"],
        "header_values": ["IIS", "Microsoft-IIS"],
    },
    # CDNs
    "Cloudflare": {
        "category": "CDN",
        "confidence": "high",
        "headers": ["Server", "Set-Cookie"],
        "header_values": ["cloudflare", "__cf_bm"],
    },
    "AWS CloudFront": {
        "category": "CDN",
        "confidence": "medium",
        "headers": ["Server"],
        "header_values": ["CloudFront"],
    },
    "Akamai": {
        "category": "CDN",
        "confidence": "high",
        "headers": ["Server"],
        "header_values": ["Akamai"],
    },
}


class TechStackDetector:
    """Detects technology stack used by target website."""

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
        return any(hostname.startswith(p) for p in (
            "localhost", "127.", "10.", "192.168.", "172.16.", "0.0.0.0"
        ))

    def detect(self, page: CrawledPage) -> List[Dict[str, Any]]:
        """Detect technologies from page HTML and headers."""
        from urllib.parse import urlparse
        technologies: List[Dict[str, Any]] = []

        parsed = urlparse(page.url)
        domain = parsed.netloc

        # Only check once per domain
        if domain in self._checked_domains:
            return technologies
        self._checked_domains.add(domain)

        if self._is_internal(parsed.hostname or ""):
            return technologies

        # Check each technology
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
        from urllib.parse import urlparse
        config = TECH_PATTERNS[tech_name]

        # Check URL/JS patterns
        if "_compiled_patterns" in config:
            for pattern in config["_compiled_patterns"]:
                if pattern.search(page.html):
                    return config["confidence"]

        # Check HTML patterns
        if "_compiled_html" in config:
            for pattern in config["_compiled_html"]:
                if pattern.search(page.html):
                    return config["confidence"]

        # Check response headers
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
```

- [ ] **Step 2: Commit**

```bash
git add scanner/src/detectors/techstack.py
git commit -m "scanner: add techstack detector for technology identification"
```

---

## Task 2: Integrate into Main Scanner

**Files:**
- Modify: `scanner/src/main.py:193-211`

- [ ] **Step 1: Add import**

At line ~21 (with other detector imports):
```python
from detectors.techstack import TechStackDetector
```

- [ ] **Step 2: Add to detector list**

Around line 194 (in main() function, Phase 2 section):
```python
# Add techstack detector
all_detectors["TechStack"] = TechStackDetector()
```

- [ ] **Step 3: Commit**

```bash
git add scanner/src/main.py
git commit -m "scanner: integrate techstack detector into scan pipeline"
```

---

## Task 3: Handle Results in Backend

**Files:**
- Modify: `backend/prisma/schema.prisma`
- Modify: `backend/src/services/queue.ts`

- [ ] **Step 1: Add technology field to schema**

In `backend/prisma/schema.prisma`, add after the Vulnerability model:
```prisma
model Technology {
  id              String    @id @default(uuid()) @db.Text
  impacted_job_id String    @db.Text
  name            String    @db.Text
  category        String    @db.Text
  confidence      String    @db.Text
  created_at      DateTime  @default(now())
  job             ScanJob   @relation(fields: [impacted_job_id], references: [job_id], onDelete: Cascade)

  @@map("technologies")
}
```

In ScanJob model, add relation:
```prisma
technologies     Technology[]
```

- [ ] **Step 2: Run Prisma generate**

```bash
cd backend && npx prisma generate
```

- [ ] **Step 3: Save tech results in queue.ts**

In the part where vulnerabilities are saved, add similar logic for technologies:
```typescript
// After saving vulnerabilities
if (data.technologies?.length) {
  for (const tech of data.technologies) {
    await prisma.technology.create({
      data: {
        impacted_job_id: job.job_id,
        name: tech.name,
        category: tech.category,
        confidence: tech.confidence,
      },
    });
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add backend/prisma/schema.prisma backend/src/services/queue.ts
git commit -m "backend: add technology model and storage for tech detection results"
```

---

## Task 4: Add Tech Display in Frontend

**Files:**
- Modify: `frontend/src/pages/ReportPage.tsx`
- May need new: `frontend/src/components/TechStackCard.tsx`

- [ ] **Step 1: Add API type for technologies**

In the scan result type, add:
```typescript
interface Technology {
  id: string;
  name: string;
  category: string;
  confidence: string;
}
```

- [ ] **Step 2: Create TechStackCard component**

Create `frontend/src/components/TechStackCard.tsx`:
```typescript
import { Server, Code, Layout, Cloud, Database } from 'lucide-react';

const iconMap = {
  Frontend: Code,
  Backend: Server,
  CMS: Layout,
  Server: Server,
  CDN: Cloud,
  Database: Database,
};

export function TechStackCard({ technologies }: { technologies: Technology[] }) {
  const byCategory = technologies.reduce((acc, tech) => {
    acc[tech.category] = acc[tech.category] || [];
    acc[tech.category].push(tech);
    return acc;
  }, {} as Record<string, Technology[]>);

  return (
    <div className="card p-6">
      <h2 className="text-lg font-semibold mb-4">Technology Stack</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {Object.entries(byCategory).map(([category, techs]) => (
          <div key={category}>
            <h3 className="text-sm font-medium text-ink-muted mb-2">{category}</h3>
            <div className="flex flex-wrap gap-2">
              {techs.map((tech) => (
                <span
                  key={tech.name}
                  className="px-3 py-1 bg-cream-50 rounded-full text-sm"
                  title={`${tech.confidence} confidence`}
                >
                  {tech.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Add to ReportPage**

Import and use the TechStackCard in the report page where vulnerabilities are shown.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/
git commit -m "frontend: add technology stack display in reports"
```

---

## Plan Verification

Checklist:
- [ ] TechStack detector created with 20+ patterns
- [ ] Integrated into main scanner pipeline
- [ ] Database schema updated
- [ ] Backend saves technology results
- [ ] Frontend displays in report page

---

**Plan complete. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**