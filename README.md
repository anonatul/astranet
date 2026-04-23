# AstraNet - Cloud-Based Web Vulnerability Scanner

A production-ready, full-stack web vulnerability scanner that detects OWASP Top 10 vulnerabilities with real-time monitoring and exportable reports.

## Architecture

```
astranet/
├── backend/          # Node.js/Express API + BullMQ + Socket.io + Prisma
├── frontend/         # React + Tailwind CSS + Chart.js (Vite)
├── scanner/          # Python vulnerability scanner (stdlib only)
├── project-docs/     # PRD, architecture, and design documentation
├── docker-compose.yml
└── .gitignore
```

## Quick Start

### Prerequisites
- Node.js 20+
- Python 3.10+
- PostgreSQL 15+
- Redis 7+
- Docker (optional, for containerized setup)

### Development

```bash
# 1. Start databases
docker-compose up -d postgres redis

# 2. Backend
cd backend
npm install
npx prisma generate
npx prisma db push     # Create tables
npm run dev

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Production (Docker)

```bash
docker-compose up --build
```

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | User registration | No |
| POST | `/api/auth/login` | User login | No |
| POST | `/api/scan` | Start vulnerability scan | JWT |
| GET | `/api/scan` | List user's scans | JWT |
| GET | `/api/scan/:jobId` | Get scan details + vulns | JWT |
| GET | `/api/report/:jobId?format=pdf\|html` | Download report | JWT |
| GET | `/api/health` | Health check | No |

### Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `progress` | Server → Client | Live crawl/scan progress with percentage |
| `vulnerability` | Server → Client | Real-time vulnerability detection alert |
| `complete` | Server → Client | Scan job finished |

## Scanner Capabilities

- **Crawling**: Multi-threaded web crawling via ThreadPoolExecutor (depth 1-3)
- **SQL Injection**: Error-based detection with 30+ SQL error patterns
- **XSS**: Reflected XSS detection via canary payload injection
- **CSRF**: Missing CSRF token detection in POST forms
- **Security Headers**: Checks 7 critical HTTP security headers
- **CVSS Scoring**: CVSS-inspired severity scores for all findings

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS, Chart.js, Vite |
| Backend | Node.js, Express, TypeScript, Socket.IO, BullMQ |
| Database | PostgreSQL 15, Prisma ORM |
| Queue | Redis 7, BullMQ |
| Scanner | Python 3 (stdlib only — no external deps) |
| Auth | JWT (jsonwebtoken), bcrypt |
| Reports | PDFKit (PDF), HTML template engine |

## Security

- JWT authentication with configurable expiry
- bcrypt password hashing (12 rounds)
- Helmet security headers
- CORS configuration
- Rate limiting (scan endpoints: 2/sec, general: 100/min)
- Input validation via express-validator
- Built-in rate limiting in scanner (0.3s between requests)
- Authorization warning before scanning

## Environment Variables

See `backend/.env.example` for all available configuration options.