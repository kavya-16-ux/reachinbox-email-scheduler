# ReachInbox Email Scheduler & Queueing Engine

A distributed, fault-tolerant email dispatch and scheduling platform designed to handle delayed batch dispatches, rate limiting, and sub-millisecond search indexing without losing state across restarts.

---

## Architecture Overview

```text
+---------------------------------------+
|    Frontend: Next.js 14 + NextAuth    |
+---------------------------------------+
                    |
                    v (REST API)
+---------------------------------------+
| Backend: Express + TypeScript+ Prisma |
+---------------------------------------+
        |                       |
        v                       v
+------------------+   +-------------------+
| MySQL (Port 3307)|   | Redis (Port 6379) |
| (reachinbox_db)  |   |(Delayed ZSET Queue|
+------------------+   +-------------------+
                                |
                                v
                       +-------------------+
                       |   BullMQ Worker   |
                       | (Concurrency: 5)  |
                       +-------------------+
                                |
        +-----------------------+-----------------------+
        |                                               |
        v (Sandbox Delivery)                            v (Full-Text Indexing)
+------------------------+             +-------------------------------+
| Ethereal SMTP Provider |             | Elasticsearch (Port 9200)     |
+------------------------+             +-------------------------------+

### 1. How Scheduling Works
- Bulk dispatches do not use volatile in-memory timers (setTimeout).
- Each email job is submitted to BullMQ backed by Redis Sorted Sets (ZSETs) with an absolute Unix execution score:
  Timestamp = Date.now() + ScheduleDelay + (Index * PacingDelay)
- Jobs remain securely inside the Redis DELAYED set until their specific execution timestamp is reached, at which point BullMQ promotes them to WAITING for worker pickup.

### 2. How Persistence on Restart is Handled
- Every message record is dual-written:
  1. MySQL via Prisma: Persists message metadata, bodies, recipient details, and lifecycle states (SCHEDULED, SENT, RESCHEDULED, FAILED).
  2. Redis: Persists the serialized job payload, metadata, and scheduled execution timers.
- If the Express server or worker stops mid-countdown, no pending emails are lost. When restarted, the BullMQ worker reconnects to Redis and immediately resumes countdowns and queue execution.

### 3. How Rate Limiting & Concurrency are Implemented
- Worker Concurrency: Controlled via WORKER_CONCURRENCY=5, allowing parallel dispatches across non-conflicting jobs.
- Hourly Rate Limiter: Enforces sender throughput using a Redis sliding-window counter (MAX_EMAILS_PER_HOUR=200). When an account exceeds this threshold, excess jobs are rescheduled automatically to the next hour with status RESCHEDULED.
- Inter-Message Pacing: Supports configurable delays (e.g., 2 seconds) between consecutive emails to prevent SMTP throttling and protect domain reputation.

---

## Features Implemented

### Backend
- Distributed Scheduling: BullMQ + Redis ZSET delayed queue architecture.
- Persistent Storage: Prisma ORM schema managing message state in MySQL (reachinbox_db).
- Sliding-Window Rate Limiting: Redis-backed hourly dispatch limits (MAX_EMAILS_PER_HOUR=200).
- Worker Concurrency & Pacing: Parallel job execution (WORKER_CONCURRENCY=5) with inter-message pacing.
- Automatic Retries: Exponential backoff retry mechanism (3 attempts) on network or delivery failure.
- Full-Text Search Engine: Elasticsearch multi-match queries with typo tolerance (fuzziness: 'AUTO').
- Live Administration Board: Bull-Board mounted at /admin/queues for pausing, resuming, and auditing jobs.

### Frontend
- Google OAuth Login: NextAuth.js implementation displaying user avatar, display name, email, and logout option.
- Main Dashboard: Real-time analytical stats cards for scheduled queues, sent history, and service status.
- Lead Upload & Parsing: Browser-based CSV lead parsing using PapaParse with instant recipient count detection.
- Scheduling Controls: Configurable start delay, inter-message pacing delay, and rate parameters.
- Scheduled Queue Table: Live tracking table showing pending recipients, scheduled execution times, and status badges.
- Sent History & Search: Instant full-text search bar powered by Elasticsearch with multi-match querying.

---

## Prerequisites & Environment Setup

### 1. Active Docker Containers
Ensure your Redis, MySQL, and Elasticsearch containers are running:
docker start reachinbox_redis reachinbox_mysql reachinbox_es

- Redis: Port 6379
- MySQL: Port 3307 (mapped to internal 3306)
- Elasticsearch: Port 9200

### 2. Backend Environment Variables (backend/.env)
DATABASE_URL="mysql://root:rootpassword@localhost:3307/reachinbox_db"
REDIS_HOST="127.0.0.1"
REDIS_PORT=6379
ELASTICSEARCH_URL="http://localhost:9200"
PORT=5000
MAX_EMAILS_PER_HOUR=200
WORKER_CONCURRENCY=5

### 3. Frontend Environment Variables (frontend/.env.local)
NEXT_PUBLIC_API_URL="http://localhost:5000/api"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="reachinbox_scheduler_secure_secret_key"
GOOGLE_CLIENT_ID="your_google_client_id"
GOOGLE_CLIENT_SECRET="your_google_client_secret"

---

## Running the Application

### 1. Database Setup & Sync
cd backend
npx prisma db push

### 2. Start Backend Server
cd backend
npm run dev
- API Server: http://localhost:5000
- Bull-Board Queue Dashboard: http://localhost:5000/admin/queues

### 3. Start Frontend App
cd frontend
npm run dev
- Dashboard: http://localhost:3000

---

## Assumptions, Shortcuts & Trade-offs

1. Ethereal SMTP Sandbox: Integrated Ethereal Email transport to allow end-to-end delivery auditing without third-party email service quotas.
2. Client-Side CSV Parsing: Extracted email leads directly in the browser using PapaParse to avoid high memory and disk overhead on the backend.
3. Elasticsearch Fuzziness: Configured fuzziness: 'AUTO' across recipient, subject, and body fields to ensure typo-tolerant search results.
4. Local Cluster Security: Elasticsearch runs with security features disabled (xpack.security.enabled=false) to eliminate SSL/TLS configuration complexity during local evaluation.
