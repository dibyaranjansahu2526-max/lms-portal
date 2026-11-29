# LMS Portal

A full-stack Learning Management System with a Spring Boot REST API and a React + Vite front end. It supports three roles — **Admin**, **Teacher**, and **Student** — with JWT authentication, course and lesson management, server-scored quizzes and mock tests, Razorpay checkout with coupon discounts, progress tracking, notifications, PDF certificates and receipts, and public certificate verification.

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features by role](#features-by-role)
- [Tech stack and versions](#tech-stack-and-versions)
- [Project structure](#project-structure)
- [Database](#database)
- [API reference](#api-reference)
- [Security design](#security-design)
- [Setup](#setup)
- [Secrets and `secrets.properties`](#secrets-and-secretsproperties)
- [Demo accounts](#demo-accounts)
- [Tests and verification](#tests-and-verification)

## Overview

The application is split into two independently runnable projects:

- `backend/` — Spring Boot 3.4.5 REST API using Spring Security, Spring Data JPA, MySQL by default, H2 for a local `dev` profile, JJWT, and OpenPDF.
- `frontend/` — React 18 single-page app using Vite 8, React Router 7, Axios, Tailwind CSS, and Lucide icons.

`DataInitializer` seeds demo users, courses, lessons, quizzes, reviews, enrollments, mock tests, and mock attempts on startup, so the UI is useful immediately after a fresh database is created.

Screenshots in this README were generated from the running app by a dev-only Playwright script. The script reads demo credentials from the seeder at runtime instead of duplicating them.

## Screenshots

All images are **1440 × 900** PNGs saved in [`screenshots/`](screenshots/). Generate them with:

```bash
cd frontend
npx playwright install chromium   # first time only
npm run screenshots
```

The script expects the frontend at `http://localhost:5173` and the API at `http://localhost:8080/api`. Set `LMS_FRONTEND_URL` if the frontend runs elsewhere.

| File | View |
| --- | --- |
| [`login.png`](screenshots/login.png) | Public sign-in page |
| [`dashboard.png`](screenshots/dashboard.png) | Student dashboard |
| [`catalog.png`](screenshots/catalog.png) | Student course catalog |
| [`payments.png`](screenshots/payments.png) | Student payment history |
| [`mock-tests.png`](screenshots/mock-tests.png) | Student mock-test list |
| [`mock-result.png`](screenshots/mock-result.png) | Mock-test result review |
| [`analytics.png`](screenshots/analytics.png) | Teacher analytics |
| [`revenue.png`](screenshots/revenue.png) | Admin revenue dashboard |
| [`coupons.png`](screenshots/coupons.png) | Admin coupon manager |
| [`notifications.png`](screenshots/notifications.png) | Notification dropdown |
| [`verify.png`](screenshots/verify.png) | Public certificate verification |

The script lives at [`tools/screenshots.mjs`](tools/screenshots.mjs) and is registered as the `screenshots` npm script in [`frontend/package.json`](frontend/package.json).

## Features by role

### Public

- `/login` — email/password sign-in with show/hide password, demo-role quick-fill, and links to registration and password reset.
- `/register` — student self-registration; the backend always assigns `STUDENT`.
- `/forgot-password` and `/reset-password` — token-based password reset flow.
- `/verify` — public certificate verification by code; shows student, course, and issue date for a valid code.
- Catch-all 404 page.

### Shared authenticated features

- `/profile` — view name, email, role, and join date; update display name; change password with old-password verification.
- Notification bell — polls unread count every 30 seconds, lists enrollment/quiz/certificate notifications, and supports mark-one and mark-all read.
- Light/dark theme stored in `localStorage`.
- Route guards restore the JWT session, redirect unauthenticated users, and prevent cross-role navigation.

### Student

| Route | Features |
| --- | --- |
| `/student/dashboard` | Welcome summary, enrolled/completed/certificate counts, continue-learning cards, and course recommendations. |
| `/student/catalog` | Paginated published courses (12/page), search, category filter, sorting, wishlist, free enrollment, and paid checkout. |
| `/student/courses` | Enrolled courses, progress, completion badges, continue-learning links, and PDF certificate download. |
| `/student/courses/:courseId` | Course details, price and coupon preview, reviews, enroll/buy, wishlist, and review submission/edit for enrolled students. |
| `/student/courses/:courseId/learn` | Ordered lessons, text content, YouTube embed or external video link, materials, mark-complete, progress, quiz links, and certificate download when eligible. |
| `/student/quizzes/:quizId` | Server-scored quiz without leaked correct answers, result, retake, and certificate unlock. |
| `/student/payments` | Payment history with amounts, status, order/payment IDs, coupon discounts, and PDF receipts. |
| `/student/wishlist` | Saved courses with remove, free enroll, and paid purchase actions. |
| `/student/mock-tests` | Published tests with duration, question count, marks, best score, attempts, and marking scheme. |
| `/student/mock-tests/:testId/start` | Timed attempt with server-saved answers, question navigator, and submit confirmation. |
| `/student/mock-tests/:testId/results/:attemptId` | Score, pass/fail, counts, time taken, auto-submit badge, and full answer review. |
| `/student/mock-tests/:testId/history` | All submitted attempts and review links. |
| `/student/mock-tests/:testId/leaderboard` | Top 10 by best attempt with score, percentage, time, and date. |

### Teacher

| Route | Features |
| --- | --- |
| `/teacher/courses` | Course studio with status, content counts, edit/delete, and links to lessons, quizzes, and students. |
| `/teacher/courses/new` | Create a course with title, category, INR price (`0` = free), description, cover URL, and published flag. |
| `/teacher/courses/:courseId/edit` | Edit own course fields. |
| `/teacher/courses/:courseId/lessons` | Create, edit, and delete lessons with text, video URL, material URL, and display order. |
| `/teacher/courses/:courseId/quizzes` | Build quizzes with four options and exactly one correct answer per question. |
| `/teacher/courses/:courseId/students` | Enrolled students with enrollment date, progress, and completion status. |
| `/teacher/analytics` | Enrollment/completion/quiz summary, enrollments-per-course chart, and per-course performance table. |
| `/teacher/mock-tests` | Create, edit, publish, and delete timed mock tests with custom marking schemes. |
| `/teacher/mock-tests/:testId/questions` | Manage a four-option question bank with one correct answer per question. |

### Admin

| Route | Features |
| --- | --- |
| `/admin` | Platform counts for users, students, teachers, courses, enrollments, lessons, and quizzes. |
| `/admin/users` | Searchable users with role badges, join dates, and delete action; self-delete is blocked. |
| `/admin/courses` | Searchable course list with teacher, content counts, status, and delete action. |
| `/admin/revenue` | Successful revenue, payment count, 30-day chart, per-course revenue, and recent orders. |
| `/admin/coupons` | Create coupons with 1–100% discount, future expiry, and max uses; activate, deactivate, and delete. |

## Tech stack and versions

Versions below are the declared values in [`backend/pom.xml`](backend/pom.xml) and [`frontend/package.json`](frontend/package.json).

### Backend

| Component | Version / source |
| --- | --- |
| Java | `17` (`<java.version>`) |
| Spring Boot parent | `3.4.5` |
| Spring Web, Data JPA, Security, Validation | Managed by Spring Boot `3.4.5` |
| MySQL Connector/J | Runtime; version managed by Spring Boot `3.4.5` |
| H2 | Runtime; version managed by Spring Boot `3.4.5` |
| JJWT (`api`, `impl`, `jackson`) | `0.12.6` |
| OpenPDF | `1.3.30` |
| Spring Boot Test, Spring Security Test | Test scope; managed by Spring Boot `3.4.5` |
| Build plugin | `spring-boot-maven-plugin` |

### Frontend

| Package | Declared version |
| --- | --- |
| `react` | `^18.3.1` |
| `react-dom` | `^18.3.1` |
| `react-router-dom` | `^7.18.5` |
| `axios` | `^1.7.9` |
| `lucide-react` | `^0.468.0` |
| `vite` | `^8.3.6` |
| `@vitejs/plugin-react` | `^6.2.1` |
| `tailwindcss` | `^3.4.17` |
| `postcss` | `^8.4.49` |
| `autoprefixer` | `^10.4.20` |
| `playwright` | `^1.65.1` (dev dependency for screenshots) |

Frontend config: Vite dev server on port `5173`; Tailwind with `darkMode: 'class'`; Axios base URL from `VITE_API_URL`, defaulting to `http://localhost:8080/api`.

## Project structure

```text
lmsportal/
├── README.md
├── tools/
│   └── screenshots.mjs              # dev-only Playwright screenshot generator
├── screenshots/                     # 1440x900 PNG output
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/lms/
│       │   │   ├── config/          # Security, JWT, CORS, DataInitializer
│       │   │   ├── controller/      # REST endpoints
│       │   │   ├── dto/             # request/response records
│       │   │   ├── entity/          # JPA entities
│       │   │   ├── exception/       # API errors and global handler
│       │   │   ├── repository/      # Spring Data repositories
│       │   │   └── service/         # business rules
│       │   └── resources/
│       │       ├── application.properties
│       │       └── application-dev.properties
│       └── test/java/com/lms/service/
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env.example
    ├── index.html
    └── src/
        ├── App.jsx                  # routes and role guards
        ├── main.jsx                 # providers and router
        ├── api/                     # Axios client, payments, coupons, helpers
        ├── components/              # layout, navbar, cards, alerts, coupon field
        ├── context/                 # AuthContext, ThemeContext
        ├── hooks/                   # useCoupon
        └── pages/
            ├── auth/                # login, register, forgot/reset password
            ├── public/              # certificate verification
            ├── student/
            ├── teacher/
            ├── admin/
            └── Profile.jsx
```

## Database

The default profile uses MySQL (`lms_db` by default). The `dev` profile uses a file-based H2 database at `./data/lms_dev`. Hibernate is configured with `ddl-auto=update`, so tables are created/updated on startup.

All 20 JPA entities use `Long id` with `GenerationType.IDENTITY`. `Role` (`ADMIN`, `TEACHER`, `STUDENT`) and `PaymentStatus` (`CREATED`, `SUCCESS`, `FAILED`) are enums stored as strings, not tables.

| Table | Key columns / notes |
| --- | --- |
| `users` | Unique `email`; `name`, BCrypt `password`, `role`, `created_at`. |
| `courses` | `teacher_id` FK, `title`, `description`, `category`, `image_url`, `price` (paise-equivalent long; `0` = free), `published`, `created_at`. |
| `lessons` | `course_id` FK, `title`, `content`, `video_url`, `material_url`, `lesson_order`. |
| `enrollments` | `student_id` + `course_id` unique; `enrolled_at`, `completed`, `completed_at`, unique `certificate_code`. |
| `lesson_progress` | `student_id` + `lesson_id` unique; `completed`, `completed_at`. |
| `coupons` | Unique `code` (uppercased), `discount_percent`, `expires_at`, `max_uses`, `used_count`, `active`, `created_at`. |
| `quizzes` | `course_id` FK, `title`, `description`, `passing_score`. |
| `questions` | `quiz_id` FK, `text`, `question_order`. |
| `question_options` | `question_id` FK, `text`, `correct`, `option_order`. |
| `quiz_attempts` | `student_id` + `quiz_id` FKs, `score`, `passed`, `correct_answers`, `total_questions`, `attempted_at`. |
| `reviews` | `student_id` + `course_id` unique, `rating`, `comment`, `created_at`. |
| `wishlists` | `student_id` + `course_id` unique, `created_at`. |
| `notifications` | `user_id` FK, `message`, `type` (`ENROLLMENT`, `QUIZ_PASSED`, `CERTIFICATE`), `is_read`, `created_at`. |
| `password_reset_tokens` | Unique `token`, `user_id` FK, `expires_at`, `used`. |
| `payments` | Unique `razorpay_order_id`; `student_id` + `course_id` FKs, `razorpay_payment_id`, `amount` (paise), `coupon_code`, `original_amount_paise`, `discount_paise`, `coupon_usage_recorded`, `status`, `created_at`. |
| `mock_tests` | `teacher_id` FK, `title`, `description`, `category`, `duration_minutes`, `total_marks`, `marks_per_correct`, `negative_marks`, `published`, `created_at`. |
| `mock_questions` | `mock_test_id` FK, `text`, `question_order`. |
| `mock_options` | `question_id` FK, `text`, `correct`, `option_order`. |
| `mock_attempts` | `student_id` + `mock_test_id` FKs, `started_at`, `submitted_at`, `status`, `score`, `total_marks`, `passed`, counts, `time_taken_seconds`. |
| `mock_answers` | `attempt_id` FK, snapshots of question/option text and IDs, `correct`, `answered`, `marks_awarded`. |

`mock_answers.question_id`, `selected_option_id`, and `correct_option_id` are snapshot `Long` columns, not JPA foreign keys.

### Entity relationships

```mermaid
erDiagram
    users ||--o{ courses : teaches
    users ||--o{ enrollments : enrolls
    users ||--o{ lesson_progress : progresses
    users ||--o{ quiz_attempts : attempts
    users ||--o{ reviews : writes
    users ||--o{ wishlists : saves
    users ||--o{ notifications : receives
    users ||--o{ password_reset_tokens : resets
    users ||--o{ payments : makes
    users ||--o{ mock_tests : authors
    users ||--o{ mock_attempts : takes

    courses ||--o{ lessons : contains
    courses ||--o{ quizzes : contains
    courses ||--o{ enrollments : has
    courses ||--o{ reviews : receives
    courses ||--o{ wishlists : appears_in
    courses ||--o{ payments : purchased_by

    lessons ||--o{ lesson_progress : tracked_by
    quizzes ||--o{ questions : contains
    quizzes ||--o{ quiz_attempts : has
    questions ||--o{ question_options : offers

    coupons ||--o{ payments : discounts

    mock_tests ||--o{ mock_questions : contains
    mock_tests ||--o{ mock_attempts : has
    mock_questions ||--o{ mock_options : offers
    mock_attempts ||--o{ mock_answers : records
```

`coupons` relates to `payments` through the `payments.coupon_code` string rather than a JPA foreign key; the diagram shows the logical link.

## API reference

All paths are relative to `http://localhost:8080`. Roles follow `SecurityConfig` and controller-level `@PreAuthorize` rules.

### Public and authentication

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a student |
| `POST` | `/api/auth/login` | Authenticate and return a JWT |
| `POST` | `/api/auth/forgot-password` | Issue a password-reset token |
| `POST` | `/api/auth/reset-password` | Reset a password using a token |
| `GET` | `/api/auth/me` | Current user (requires a valid JWT in practice) |
| `GET` | `/api/certificates/verify/{code}` | Public certificate verification |

### Shared authenticated

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/courses` | Browse published courses (`search`, `category`, `sort`, `page`, `size`) |
| `GET` | `/api/courses/categories` | List published categories |
| `GET` | `/api/courses/{courseId}` | Course details (unpublished courses hidden from non-owners) |
| `GET` | `/api/courses/{courseId}/reviews` | Review summary and viewer's review flag |
| `GET` | `/api/profile` | Get my profile |
| `PUT` | `/api/profile` | Update my display name |
| `PUT` | `/api/profile/password` | Change my password |
| `GET` | `/api/notifications` | My notifications |
| `GET` | `/api/notifications/unread-count` | My unread count |
| `PUT` | `/api/notifications/{notificationId}/read` | Mark one notification read |
| `PUT` | `/api/notifications/read-all` | Mark all my notifications read |

### Admin

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | Platform counts |
| `GET` | `/api/admin/users` | List users |
| `DELETE` | `/api/admin/users/{userId}` | Delete user (self-delete blocked) |
| `GET` | `/api/admin/courses` | List all courses |
| `DELETE` | `/api/admin/courses/{courseId}` | Delete course |
| `POST` | `/api/admin/coupons` | Create coupon |
| `GET` | `/api/admin/coupons` | List coupons |
| `POST` | `/api/admin/coupons/{couponId}/activate` | Activate coupon |
| `POST` | `/api/admin/coupons/{couponId}/deactivate` | Deactivate coupon |
| `DELETE` | `/api/admin/coupons/{couponId}` | Delete coupon |
| `GET` | `/api/admin/revenue` | Revenue overview |
| `GET` | `/api/admin/revenue/summary` | Revenue summary |
| `GET` | `/api/admin/revenue/courses` | Revenue by course |
| `GET` | `/api/admin/revenue/daily` | Daily revenue |
| `GET` | `/api/admin/revenue/recent` | Recent payments |

### Teacher

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/teacher/courses` | My courses |
| `POST` | `/api/teacher/courses` | Create course |
| `PUT` | `/api/teacher/courses/{courseId}` | Update own course |
| `DELETE` | `/api/teacher/courses/{courseId}` | Delete own course |
| `GET` | `/api/teacher/courses/{courseId}/lessons` | Lessons in own course |
| `POST` | `/api/teacher/courses/{courseId}/lessons` | Add lesson |
| `PUT` | `/api/teacher/lessons/{lessonId}` | Update lesson |
| `DELETE` | `/api/teacher/lessons/{lessonId}` | Delete lesson |
| `GET` | `/api/teacher/courses/{courseId}/quizzes` | Quizzes in own course |
| `POST` | `/api/teacher/courses/{courseId}/quizzes` | Create quiz |
| `PUT` | `/api/teacher/quizzes/{quizId}` | Update quiz |
| `DELETE` | `/api/teacher/quizzes/{quizId}` | Delete quiz |
| `GET` | `/api/teacher/courses/{courseId}/students` | Enrolled students and progress |
| `GET` | `/api/teacher/analytics/courses` | Per-course analytics |
| `GET` | `/api/teacher/mock-tests` | My mock tests |
| `GET` | `/api/teacher/mock-tests/{testId}` | Mock-test detail |
| `POST` | `/api/teacher/mock-tests` | Create mock test |
| `PUT` | `/api/teacher/mock-tests/{testId}` | Update own mock test |
| `DELETE` | `/api/teacher/mock-tests/{testId}` | Delete own mock test |
| `POST` | `/api/teacher/mock-tests/{testId}/questions` | Add question |
| `PUT` | `/api/teacher/mock-tests/{testId}/questions/{questionId}` | Update question |
| `DELETE` | `/api/teacher/mock-tests/{testId}/questions/{questionId}` | Delete question |

### Student

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/courses/{courseId}/enroll` | Enroll in a free published course |
| `GET` | `/api/student/courses` | My enrollments and progress |
| `GET` | `/api/student/courses/{courseId}/learning` | Lessons, quizzes, and progress for an enrolled course |
| `POST` | `/api/student/lessons/{lessonId}/complete` | Mark lesson complete |
| `GET` | `/api/student/quizzes/{quizId}` | Quiz without correct answers |
| `POST` | `/api/student/quizzes/{quizId}/attempts` | Submit quiz answers |
| `GET` | `/api/student/wishlist` | My wishlist |
| `POST` | `/api/student/wishlist/{courseId}` | Add to wishlist |
| `DELETE` | `/api/student/wishlist/{courseId}` | Remove from wishlist |
| `POST` | `/api/student/courses/{courseId}/reviews` | Create review |
| `PUT` | `/api/student/courses/{courseId}/reviews` | Edit own review |
| `GET` | `/api/student/courses/{courseId}/certificate` | Download PDF certificate |
| `GET` | `/api/student/mock-tests` | Published mock tests |
| `POST` | `/api/student/mock-tests/{testId}/attempts` | Start or resume an attempt |
| `PUT` | `/api/student/mock-attempts/{attemptId}/answers/{questionId}` | Save one answer |
| `POST` | `/api/student/mock-attempts/{attemptId}/submit` | Submit an attempt |
| `GET` | `/api/student/mock-attempts/{attemptId}/result` | Attempt result |
| `GET` | `/api/student/mock-tests/{testId}/attempts` | My attempt history |
| `GET` | `/api/student/mock-tests/{testId}/leaderboard` | Top-10 leaderboard |
| `POST` | `/api/student/coupons/validate` | Validate a coupon for a course |
| `GET` | `/api/student/payments` | My payment history |
| `GET` | `/api/student/payments/{paymentId}/receipt` | Download successful-payment receipt |
| `POST` | `/api/student/payments/create-order` | Create Razorpay order or direct-enroll at 100% discount |
| `POST` | `/api/student/payments/verify` | Verify signature, mark success, and enroll |

## Security design

### JWT and sessions

- `POST /api/auth/login` returns a JWT signed with HMAC SHA-256 via JJWT `0.12.6`.
- Claims: subject = email, `role`, `userId`, issued-at, and expiration. Default lifetime is `86400000` ms (24 hours), overridable with `JWT_EXPIRATION_MS`.
- Clients send `Authorization: Bearer <token>`; the JWT filter loads the user and sets Spring Security authorities.
- Sessions are stateless; CSRF is disabled because authentication is token-based.
- Passwords are hashed with `BCryptPasswordEncoder`. `CustomUserDetailsService` adds `ROLE_` authorities from the stored role.
- CORS origins come from `CORS_ALLOWED_ORIGIN`; `Content-Disposition` is exposed for PDF downloads.
- Errors are JSON: `401` for missing/invalid authentication and `403` for forbidden access.

### Role checks

- URL rules protect `/api/admin/**`, `/api/teacher/**`, and `/api/student/**`.
- `@EnableMethodSecurity` plus controller-level `@PreAuthorize` adds explicit `ADMIN`/`STUDENT` checks on admin coupon/revenue and student coupon/payment controllers.
- The frontend mirrors this with `ProtectedRoute` per role, but the backend remains the source of truth.

### IDOR and ownership protection

Services re-check ownership using the authenticated user, not client-supplied IDs:

- Teachers can update/delete only their own courses, lessons, quizzes, mock tests, questions, and can view only their own students (`requireOwnedCourse`, `requireOwnedTest`).
- Students can access only their own enrollments, quiz/mock attempts, notifications, wishlist, and receipts (`requireEnrollment`, `requireOwnedAttempt`, `markRead`, `generateReceipt`).
- Reviews are looked up by `(studentId, courseId)`; only enrolled students may review.
- Admins cannot delete their own account.
- Certificate PDFs are generated only after server-side completion checks.

### Razorpay payments

- `RazorpayOrderClient` creates orders through `https://api.razorpay.com/v1/orders` using `amount` in paise, `INR`, `receipt`, and `payment_capture=1`.
- `PaymentService.verifyPayment` first loads the payment by Razorpay order ID and verifies that it belongs to the current student.
- `RazorpaySignatureVerifier.isValid` computes HMAC-SHA256 over `orderId + "|" + paymentId` with the configured secret, converts the digest to lowercase hex, and compares it with the returned signature using `MessageDigest.isEqual` (constant-time, case-insensitive input).
- Invalid signatures mark non-success payments as `FAILED` and return an error; valid signatures mark the payment `SUCCESS`, enroll the student, and record coupon usage exactly once.
- Receipts are only generated for successful payments owned by the caller.

### Mock tests

- The UI countdown is not authoritative. The deadline is `startedAt + durationMinutes + 15s` grace (`SUBMISSION_GRACE_SECONDS = 15`).
- Late answer saves and submissions finalize the attempt as `AUTO_SUBMITTED`; the score uses saved answers only when still within the deadline and caps time at the configured duration.
- Scoring, negative marks, and the `40.0%` pass threshold (`PASS_PERCENTAGE`) are server-side.
- Answer options are validated as belonging to the question, and `requireOwnedAttempt` prevents reading or submitting another student's attempt.

### Coupons

- Codes are trimmed and uppercased, unique, and must have discount `1..100`, `maxUses >= 1`, and a future expiry.
- Validation checks that the course is published and paid, the student is not already enrolled, the coupon exists and is active, has not expired, and has remaining uses.
- The server recalculates the final price; discounts are derived from the course price, never trusted from the client.
- Usage is incremented atomically only once per successful payment through `couponUsageRecorded`; a 100% discount enrolls directly without Razorpay.

## Setup

### Prerequisites

- JDK 17 or newer
- Maven 3.9+ (no Maven wrapper is included)
- MySQL 8 for the default profile (or use the H2 `dev` profile)
- Node.js and npm

### 1. MySQL

Start MySQL and create the application database/user as appropriate for your local policy. The default JDBC URL uses database `lms_db` with `createDatabaseIfNotExist=true`.

```sql
CREATE DATABASE IF NOT EXISTS lms_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Provide database credentials through environment variables; keep real values outside source control:

```bash
export DB_URL='jdbc:mysql://localhost:3306/lms_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8'
export DB_USERNAME='<your database user>'
export DB_PASSWORD='<your database password>'
```

On Windows PowerShell, use `$env:DB_URL = '...'` etc.

### 2. Backend

From `backend/`:

```bash
mvn spring-boot:run
```

Optional H2 profile (no MySQL required; values shown are settings, not secrets):

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

Relevant backend environment variables:

| Variable | Purpose |
| --- | --- |
| `SERVER_PORT` | API port (default `8080`) |
| `DB_URL` | JDBC URL (default MySQL `lms_db`) |
| `DB_USERNAME` | Database user |
| `DB_PASSWORD` | Database password |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRATION_MS` | Token lifetime in milliseconds |
| `CORS_ALLOWED_ORIGIN` | Comma-separated allowed frontend origins |
| `FRONTEND_BASE_URL` | Frontend URL used in generated links |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |

Razorpay checkout will refuse to create an order when its credentials are blank/unresolved; local browsing, free enrollment, and coupon validation still work.

### 3. Frontend

From `frontend/`:

```bash
npm install
cp .env.example .env   # optional; contains only VITE_API_URL
npm run dev
```

`.env.example` contains only:

```text
VITE_API_URL=http://localhost:8080/api
```

Open `http://localhost:5173`. For a production build, set `VITE_API_URL` at build time and run `npm run build`.

### 4. Screenshots

With both servers running:

```bash
cd frontend
npx playwright install chromium
npm run screenshots
```

PNG files are written to the repository-level `screenshots/` directory.

## Secrets and `secrets.properties`

This repository **does not** contain a `secrets.properties` file, and `application.properties` has **no** `spring.config.import` for one. Spring Boot does not automatically load a file named `secrets.properties`, so this project does not currently read it.

Configuration values are supplied through `${ENV_VAR:...}` placeholders in `backend/src/main/resources/application.properties`, backed by the environment variables listed above. For local development you may provide environment variables directly, or create an untracked local config file and wire it in yourself via `spring.config.import` / an additional config location. Never commit real passwords, JWT signing secrets, Razorpay keys, or Razorpay secrets.

This README and the screenshot tooling intentionally contain placeholders only. Demo passwords exist solely in the seeder, which the screenshot script reads at runtime.

## Demo accounts

`DataInitializer` creates the following accounts. Passwords are shown as placeholders here; read the existing seeder (`backend/src/main/java/com/lms/config/DataInitializer.java`) for the local demo values.

| Role | Email | Seeded name | Password |
| --- | --- | --- | --- |
| ADMIN | `admin@lms.com` | LMS Administrator | `<seeded demo password>` |
| TEACHER | `teacher1@lms.com` | Priya Sharma | `<seeded demo password>` |
| TEACHER | `teacher2@lms.com` | Marcus Chen | `<seeded demo password>` |
| STUDENT | `student1@lms.com` | Aarav Mehta | `<seeded demo password>` |
| STUDENT | `student2@lms.com` | Sofia Ramirez | `<seeded demo password>` |
| STUDENT | `student3@lms.com` | Daniel Okafor | `<seeded demo password>` |

The seeder also creates three courses, enrollments, reviews, published mock tests, and seeded mock attempts, so the dashboard, catalog, payments, mock-test history, and result pages have data immediately.

## Tests and verification

### Backend

From `backend/`:

```bash
mvn test
```

The suite has 12 service test classes (68 tests) covering analytics, certificates, coupons, enrollment, mock tests, password reset, payments, profiles, quizzes, Razorpay order creation, Razorpay signature verification, and teacher analytics.

### Frontend

From `frontend/`:

```bash
npm run build
```

### Screenshots

From `frontend/`, with the app running:

```bash
npm run screenshots
```
