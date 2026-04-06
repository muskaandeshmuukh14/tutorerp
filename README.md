# 🎓 Home Tuition ERP v2

**A premium full-stack web application for managing home tuition services.**

> By: Muskaan Farid Deshmukh | MCA II | Roll No: 24024 | PIBM, Pune

---

## ✨ What's New in v2

| Feature | v1 | v2 |
|---|---|---|
| UI Design | Basic inline styles | Premium dark theme (Navy + Gold) |
| Typography | System fonts | DM Serif Display + DM Sans |
| Navigation | Top tab bar | Fixed sidebar with role badges |
| Tutor Browse | Plain list | Card grid with rating, tags, detail modal |
| Booking | Basic form | Modal + session type + auto hour calc |
| Rejection | No reason field | Reason field with student notification |
| Reviews | ❌ | ✅ Star rating + comment system |
| Tutor Stats | ❌ | ✅ Rating, total sessions, earnings |
| Notifications | Basic list | Type-tagged, click-to-read, unread badge |
| Payments | Basic | Method (Online/Cash/UPI/Bank), due date, description |
| Admin Tutors | Table only | Card grid + featured toggle + detail modal |
| Error handling | `alert()` | Inline toast alerts, auto-dismiss |
| Cancel booking | ❌ | ✅ Students can cancel PENDING bookings |
| Attendance | Duration missing | Duration in minutes tracked |
| DB | `home_tuition_erp` | `home_tuition_erp_v2` (new fields, reviews table) |

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios, Recharts |
| Backend | Java 17, Spring Boot 3.2, Spring Security, JPA |
| Database | MySQL 8 |
| Auth | JWT (jjwt 0.11.5), BCrypt |
| Fonts | DM Serif Display + DM Sans (Google Fonts) |

---

## 📋 Prerequisites

Install these before running:

### 1. Java 17
```
https://adoptium.net/
java -version  ← should say 17.x
```

### 2. Maven 3.8+
```
https://maven.apache.org/download.cgi
mvn -version
```

### 3. MySQL 8
```
https://dev.mysql.com/downloads/mysql/
mysql -u root -p
```

### 4. Node.js 18+ & npm
```
https://nodejs.org/
node -v   ← should say 18.x or higher
npm -v
```

---

## 🚀 Setup & Run (Step by Step)

### Step 1 — Create the Database

Open MySQL and run:

```bash
mysql -u root -p < database/schema.sql
```

Or open MySQL Workbench → open `database/schema.sql` → Execute All.

This creates the **`home_tuition_erp_v2`** database with all tables and a seeded admin user.

> **Default Admin Login:**
> - Email: `admin@tuition.com`
> - Password: `admin123`

---

### Step 2 — Configure Database Password (if needed)

Open `backend/src/main/resources/application.properties` and update:

```properties
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

---

### Step 3 — Run the Backend

```bash
cd backend
mvn spring-boot:run
```

Wait for:
```
Started HomeTuitionErpApplication on port 8080
```

The API is now live at: **http://localhost:8080**

---

### Step 4 — Run the Frontend

Open a **new terminal**:

```bash
cd frontend
npm install
npm start
```

The app opens at: **http://localhost:3000**

> The `"proxy": "http://localhost:8080"` in `package.json` routes all `/api` calls to the backend — no CORS issues during development.

---

## 👤 User Roles & Workflow

### Roles

| Role | Can Do |
|---|---|
| **Admin** | Manage all users, approve/feature tutors, view everything, create payments, mark paid |
| **Tutor** | Accept/reject bookings (with reason), mark attendance, view earnings, manage profile |
| **Student** | Browse tutors, book sessions, pay, view attendance, leave reviews |

### Complete Workflow

```
1. Admin logs in → admin@tuition.com / admin123

2. Tutor registers
   → Profile created (is_approved = false)
   → Admin approves from Tutors tab

3. Student registers
   → Browses approved tutors (with ratings, subjects, rate)
   → Sends booking request (subject, date, time, mode)

4. Tutor gets notification → Accepts or Rejects (with reason)
   → Student gets notified either way

5. Session happens
   → Tutor marks attendance (with duration)
   → Student's attendance record updated

6. Admin creates payment record → Student pays from Payments tab
   → Tutor notified of payment received

7. Student reviews completed booking (1–5 stars + comment)
   → Tutor's rating auto-recalculated
```

---

## 🗄️ Database Schema (v2)

New additions over v1:

| Table | New Columns |
|---|---|
| `users` | `avatar_initials`, `updated_at` |
| `tutor_profiles` | `is_featured`, `rating`, `total_sessions`, `languages`, `teaching_mode` |
| `student_profiles` | `board`, `school_name` |
| `bookings` | `rejection_reason`, `total_hours`, `session_type`, `updated_at` |
| `attendance` | `duration_minutes` |
| `payments` | `payment_method` (ENUM), `description`, `due_date` |
| `notifications` | `type` (ENUM), `reference_id` |
| `reviews` | **NEW TABLE** — booking_id, student_id, tutor_id, rating, comment |

---

## 🌐 API Endpoints

### Auth
| Method | URL | Description |
|---|---|---|
| POST | `/api/auth/register` | Register (STUDENT or TUTOR) |
| POST | `/api/auth/login` | Login → returns JWT |

### Users
| Method | URL | Description |
|---|---|---|
| GET | `/api/users` | All users (admin) |
| PUT | `/api/users/{id}/toggle-status` | Activate/deactivate |
| GET | `/api/users/tutors/approved` | Approved tutors list |
| PUT | `/api/users/tutors/{userId}/approve` | Approve tutor |
| PUT | `/api/users/tutors/{userId}/toggle-featured` | Feature/unfeature |
| GET/PUT | `/api/users/tutor-profile/{userId}` | Get/update tutor profile |
| GET/PUT | `/api/users/student-profile/{userId}` | Get/update student profile |

### Bookings
| Method | URL | Description |
|---|---|---|
| POST | `/api/bookings` | Create booking |
| GET | `/api/bookings/student/{id}` | Student's bookings |
| GET | `/api/bookings/tutor/{id}` | Tutor's bookings |
| PUT | `/api/bookings/{id}/status` | Update status + optional reason |
| PUT | `/api/bookings/{id}/cancel` | Cancel (student only) |

### Attendance
| Method | URL | Description |
|---|---|---|
| POST | `/api/attendance` | Mark attendance |
| GET | `/api/attendance/student/{id}` | Student records |
| GET | `/api/attendance/tutor/{id}` | Tutor records |

### Payments
| Method | URL | Description |
|---|---|---|
| POST | `/api/payments` | Create payment (admin) |
| PUT | `/api/payments/{id}/pay` | Mark as paid |
| GET | `/api/payments/tutor/{id}/earnings` | Tutor total earnings |
| GET | `/api/payments/admin/revenue` | Platform total revenue |

### Notifications
| Method | URL | Description |
|---|---|---|
| GET | `/api/notifications/user/{userId}` | Get all notifications |
| GET | `/api/notifications/user/{userId}/unread-count` | Unread count |
| PUT | `/api/notifications/{id}/read` | Mark one as read |
| PUT | `/api/notifications/user/{userId}/read-all` | Mark all as read |

### Reviews
| Method | URL | Description |
|---|---|---|
| POST | `/api/reviews` | Submit review (student) |
| GET | `/api/reviews/tutor/{tutorId}` | Tutor's reviews |

---

## 🔧 Troubleshooting

| Problem | Solution |
|---|---|
| `Access denied for user root` | Update password in `application.properties` |
| `Unknown database home_tuition_erp_v2` | Run `database/schema.sql` first |
| `Port 8080 already in use` | Kill process or set `server.port=8081` in properties |
| `npm install` fails | Use Node.js 18+ |
| Blank page after login | Check browser console; backend must be running on port 8080 |
| CORS error | Backend not running, or frontend not using proxy |
| 401 Unauthorized | JWT expired — log out and log back in |
| Tutor not appearing in student search | Admin must approve the tutor first |

---

## 📁 Project Structure

```
home-tuition-erp-v2/
├── database/
│   └── schema.sql
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/tuition/
│       ├── config/          ← JWT, Security
│       ├── controller/      ← REST endpoints
│       ├── model/           ← JPA entities
│       ├── repository/      ← Spring Data
│       └── service/         ← Business logic
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.js
│       ├── index.css        ← Design system
│       ├── components/
│       │   └── common/      ← Sidebar, UI helpers
│       ├── context/         ← AuthContext
│       ├── pages/           ← 3 role dashboards + Login + Register
│       └── services/
│           └── api.js       ← All Axios calls
└── README.md
```

---

## 🎨 Design System

- **Theme:** Deep Navy (#0a0f1e) background with Amber Gold (#f59e0b) accent
- **Typography:** DM Serif Display (headings) + DM Sans (body)
- **Layout:** Fixed sidebar (260px) + scrollable main content
- **Components:** Cards, stat cards, badges, modals, toasts, tables, forms
- **Color tokens:** CSS variables for full theme consistency

---

*Built with ❤️ — Home Tuition ERP v2*
