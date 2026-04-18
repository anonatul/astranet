# AstraNet - Web Vulnerability Scanner

Production-ready full stack implementation.

## Quick Start

### Development

```bash
# Install dependencies
cd backend && npm install
cd ../frontend && npm install
cd ../scanner && pip install -r requirements.txt

# Start databases
docker-compose up -d postgres redis

# Run backend
cd backend && npm run dev

# Run frontend
cd frontend && npm run dev
```

### Production

```bash
docker-compose up --build
```

## Project Structure

```
astranet/
├── backend/          # Node.js/Express API + BullMQ + Socket.io
├── frontend/        # React + Tailwind CSS + Chart.js
├── scanner/         # Python vulnerability scanner
├── docker-compose.yml
└── .gitignore
```

## API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login
- `POST /api/scan` - Start vulnerability scan
- `GET /api/scan/:jobId` - Get scan status
- `GET /api/report/:jobId?format=pdf|html` - Download report

## Security

- JWT authentication
- Rate limiting (1 req/sec)
- Helmet headers
- CORS configured
- Passwords bcrypt hashed