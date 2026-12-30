# MaVille - Public Works Management Platform

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-brightgreen)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)

Modern full-stack application for coordinating public works in Montreal.

**Live demo: https://maville.rayyanoumlil.com** (one-click entry for each role). Student project at Université de Montréal, not a City of Montréal service. The interface is in French.

![A report followed from a resident to a contractor, the city and back](docs/media/demo.gif)

| First page | Contractor applies |
|---|---|
| ![First page with one-click demo entry](docs/media/login.png) | ![A contractor sends a plan, dates and a cost](docs/media/apply.png) |
| **City staff approve** | **Resident follows progress** |
| ![City staff accept or refuse applications](docs/media/staff.png) | ![The resident sees each report's current step](docs/media/progress.png) |
| **Roadworks on a map** | **City dashboard** |
| ![Map of MaVille projects, open reports and city permits](docs/media/map.png) | ![Open reports, repair time and ratings by neighbourhood](docs/media/dashboard.png) |

---

## Description

**MaVille** is a web platform for managing public works in Montreal. The application facilitates communication between residents, service providers, and STPM agents.

### Key Features

- Three roles (resident, contractor, city staff), each with its own pages and one-click demo entry
- Residents report a problem and follow it step by step: reported, application received, approved, done
- A report can carry a point on the map and up to 3 photos (visible to everyone, deleted after 7 days); its page shows the dates, contractor, cost and history
- When works are done, the resident rates the repair or reopens the report
- Residents can follow a neighbourhood or a type of work and get a notification when works are planned there
- Contractors apply with a plan, dates and a cost, can withdraw, then start, pause and finish their projects
- City staff set priorities and accept or refuse applications; accepting one closes the competing ones
- Notifications for every role at each step, refreshed every 15 seconds
- Search and filters by type, priority and status for contractors and city staff
- City dashboard: open and finished reports, average repair time, late projects, ratings, by neighbourhood and type
- Searchable map and list of roadworks: MaVille projects plus the city's permits from Montréal Open Data

---

## Tech Stack

### Backend
- **Java 21** with Spring Boot 4.2.1
- **PostgreSQL 15** with Spring Data JPA
- **Swagger/OpenAPI** for API documentation
- **Docker** for containerization

### Frontend
- **Next.js 16** with TypeScript
- **React 19** with Tailwind CSS
- **React Query** for state management
- **Radix UI** components
- **Playwright** for E2E testing

---

## Installation

### Prerequisites
- Java 21+
- Node.js 20.9+
- Docker (for PostgreSQL)

### Quick Start

**1. Start PostgreSQL:**
```bash
docker-compose up -d postgres
```

**2. Start Backend:**
```bash
mvn spring-boot:run
```
Backend available at `http://localhost:7000/api`

**3. Start Frontend:**
```bash
cd frontend
npm install
npm run dev
```
Frontend available at `http://localhost:3000`

### Access Points
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:7000/api
- **Swagger UI**: http://localhost:7000/swagger-ui.html

### Test Credentials

**Resident:**
- Email: `marie@test.com`
- Password: `password123`

**Service Provider:**
- NEQ: `ABC123`
- Password: `password123`

**STPM Agent:**
- Username: `stpm1`
- Password: `password123`

---

## API Documentation

### Main Endpoints

**Authentication:**
- `POST /api/auth/login` - User login

**Residents:**
- `POST /api/residents/problemes` - Report a problem
- `GET /api/residents/travaux?recherche=` - Search public works
- `GET /api/residents/{email}/problemes` - Follow your own reports

**Service Providers:**
- `GET /api/prestataires/problemes` - View available problems
- `POST /api/prestataires/candidatures` - Submit application
- `GET /api/prestataires/{neq}/candidatures` - Your applications
- `PUT /api/prestataires/{neq}/candidatures/{id}/annuler` - Withdraw an application
- `GET /api/prestataires/{neq}/projets` - View projects
- `PUT /api/prestataires/projets/{id}` - Start, pause or finish a project

**STPM:**
- `GET /api/stpm/candidatures` - View applications
- `PUT /api/stpm/candidatures/{id}/valider` - Validate/reject application
- `PUT /api/stpm/problemes/{id}/priorite` - Update priority

Report pages, photos, follows, ratings and statistics are listed in Swagger.

**Notifications** (under `/api/residents/{email}`, `/api/prestataires/{neq}` or `/api/stpm`):
- `GET /notifications`, `PUT /notifications/marquer-lu` (all), `PUT /notifications/{id}/marquer-lu`, `DELETE /notifications/{id}`

**Full documentation:** http://localhost:7000/swagger-ui.html

---

## Testing

### Backend Tests
```bash
mvn test
```

### Frontend E2E Tests
Start the backend first. The tests run at desktop and phone size.
```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

GitHub Actions runs both on every push to `main`, the browser tests against an in-memory database.

---

## Architecture

```
MaVille-ift2255/
├── frontend/                 # Next.js application
│   ├── app/                  # Pages (App Router)
│   ├── components/           # React components
│   ├── hooks/                # Custom hooks
│   └── lib/                  # API client and utilities
│
├── src/main/java/ca/udem/maville/
│   ├── api/
│   │   ├── controller/       # REST controllers
│   │   ├── dto/              # Data Transfer Objects
│   │   └── service/          # API services
│   ├── config/               # Spring configuration
│   ├── entity/               # JPA entities
│   ├── repository/           # JPA repositories
│   └── service/              # Business services
│
├── docker-compose.yml        # Docker configuration
└── pom.xml                   # Maven configuration
```

---

## Deployment

### Production Stack
- **Backend and database**: Docker Compose on a VPS (Spring Boot, PostgreSQL 15, Caddy)
- **Frontend**: Vercel (Next.js), deployed from `main`

### Environment Variables

**Backend:**
- `DATABASE_URL` - PostgreSQL connection string
- `DATABASE_USER` - Database username
- `DATABASE_PASSWORD` - Database password
- `CORS_ORIGINS` - Allowed origins

**Frontend:**
- `NEXT_PUBLIC_API_URL` - Backend API URL

---

## License

Academic project developed for IFT2255 (Software Engineering) at Université de Montréal.

---

**Last updated: December 2026**
