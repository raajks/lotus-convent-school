# Lotus Convent School — Website & School Management ERP

A complete, production-ready **Public School Website + Role-Based School Management System (ERP)** built specifically for **Lotus Convent School**, located at **255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, Uttar Pradesh – 203207, India**.

---

## Brand Identity & Stack
- **School:** Lotus Convent School — *"Nurturing Excellence, Values & Holistic Growth"*
- **Location:** 255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, UP – 203207 (`28.6249, 77.5374`)
- **Theme:** Deep Academic Navy (`#1E3A8A`), Lotus Gold (`#F59E0B`), Soft Lotus Rose (`#E11D48`), Slate (`#F8FAFC`)
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Framer Motion, Recharts
- **Backend:** Node.js, Express.js, JWT Authentication with Role-Based Access Control (`admin`, `teacher`, `student`), Multer file uploads
- **Database:** MongoDB (Mongoose ODM) with realistic Greater Noida / Bambawar / Dadri seed data (`Nursery` to `Class 8`, `₹` INR currency)

---

## Project Structure

```text
lotus-convent-school/
├── .env.example                 # Root reference environment config
├── package.json                 # Unified workspace scripts (install, seed, dev, build)
├── server/
│   ├── .env.example             # Backend environment template
│   ├── uploads/                 # Uploaded campus gallery photos
│   └── src/
│       ├── index.js             # Express API server entry
│       ├── seed.js              # Realistic Bambawar / Greater Noida database seeder
│       ├── config/              # MongoDB connection & school constants
│       ├── middleware/          # JWT RBAC auth & Multer image upload
│       ├── models/              # 12 Mongoose schemas
│       └── routes/              # auth, public, admin, teacher, student REST APIs
└── client/
    ├── public/images/           # Local Indian campus, smart class, lab, annual day, sports images
    └── src/
        ├── context/             # AuthContext (JWT session & RBAC state)
        ├── components/public/   # Public website sections & Admission Enquiry form
        ├── components/print/    # A4 @media print Fee Receipt & Progress Report Card
        ├── components/erp/      # Admin, Teacher & Student/Parent ERP dashboards
        └── pages/               # HomePage, LoginPage (One-Click Demo Switcher), Dashboards
```

---

## Quick Setup Instructions

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v24.19)
- **MongoDB** Server running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection URI)

### 2. Configure Environment Variables (Local MongoDB or MongoDB Atlas)
Copy `.env.example` into `server/.env` (a default local `server/.env` is included for local development):
```env
PORT=5000
# For Local MongoDB:
MONGODB_URI=mongodb://127.0.0.1:27017/lotus_convent_school
# For MongoDB Atlas (Online Cloud DB):
# MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/lotus_convent_school?retryWrites=true&w=majority&appName=LotusConventERP
JWT_SECRET=lotus_convent_greater_noida_super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

> **Using MongoDB Atlas:** Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, allow your IP (or `0.0.0.0/0` for dev) under **Network Access**, paste the `mongodb+srv://...` URI (including `/lotus_convent_school` before `?`) into `server/.env`, and run `npm run seed`.

### 3. Install Dependencies
From the `lotus-convent-school` root folder:
```bash
npm install
npm run install:all
```

### 4. Seed the Database
Populate realistic Greater Noida / Bambawar / Dadri students (Nursery–Class 8), teachers, fee structures (`₹`), receipts, attendance registers, homework, exam results, behaviour reports, timetables, notices, admission leads, and gallery photos:
```bash
npm run seed
```

### 5. Run Frontend + Backend Together
```bash
npm run dev
```
- **Public School Website:** `http://localhost:5173`
- **ERP Login (with One-Click Demo Switcher):** `http://localhost:5173/login`
- **Backend API:** `http://localhost:5000/api/health`

---

## Deploying Live (GitHub + MongoDB Atlas + Vercel)

This project is pre-configured for **Vercel Multi-Service Deployment** (`vercel.json` Services mode: `client` Vite SPA + `server` Express API + `client/vercel.json` SPA rewrites) connected to **MongoDB Atlas**.

### Step 1: Set Up MongoDB Atlas (Cloud Database)
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user (e.g., `lotus_admin`) and password.
3. Under **Network Access**, click **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)** so Vercel's serverless functions can connect.
4. Click **Connect → Drivers** and copy your connection string with `/lotus_convent_school` before the `?`:
   ```env
   mongodb+srv://<username>:<password>@<cluster-url>/lotus_convent_school?retryWrites=true&w=majority&appName=LotusConventERP
   ```
5. Seed Atlas once from your local machine by putting that URI in `server/.env` and running:
   ```bash
   npm run seed
   ```

### Step 2: Push to GitHub
```bash
git add .
git commit -m "Lotus Convent School Website and ERP"
git branch -M main
git remote add origin https://github.com/<your-username>/lotus-convent-school.git
git push -u origin main
```

### Step 3: Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your `lotus-convent-school` GitHub repository.
2. Keep Framework Preset as **Other** (or let `vercel.json` configure build/output automatically).
3. Add **Environment Variables** in Vercel Project Settings:
   - `MONGODB_URI` = your MongoDB Atlas `mongodb+srv://...` connection string
   - `JWT_SECRET` = a strong random secret string
   - `JWT_EXPIRES_IN` = `7d`
4. Click **Deploy** — both your React website and `/api/*` Express endpoints will go live on one HTTPS URL!

---

## One-Click Demo Credentials (Built Into `/login`)

| Role | Name / Scholar | Login ID / Email | Password |
|---|---|---|---|
| **Principal / Super Admin** | Dr. Rajeshwari Sharma | `principal@lotusconventschool.in` | `Lotus@Admin2026` |
| **Teacher** | Mrs. Anita Verma (Class 8-A) | `anita.verma@lotusconventschool.in` | `Lotus@Teacher2026` |
| **Student / Parent** | Aarav Nagar (Class 8-A) | `LCS-2026-041` or `aarav.parent@lotusconventschool.in` | `Lotus@Student2026` |

---

## Key Features Implemented

### Public School Website (`/`)
- Top info bar with Bambawar, Greater Noida address, Admission Helpline, and quick **ERP Portal Login** button
- Hero banner with headline, **Admissions Open 2026-27**, and **Student / Staff Login** CTAs
- Live Notice Board & Circulars synced from MongoDB
- About Us, Vision & Mission, and Principal's Welcome Desk
- 4 Academic Wings (Pre-Primary, Junior Primary 1–2, Preparatory 3–5, Middle School 6–8) & 6 Campus Facilities
- Categorized Photo Gallery (*Campus & Building, Classrooms & Labs, Annual Function, Sports & Activities*) with lightbox preview
- Online Admission Enquiry Form submitting directly to the Admin Leads CRM
- Contact & Location section with embedded Google Map centered at `28.6249, 77.5374` and **Get Directions** link

### Role-Based ERP Portals
1. **Super Admin / Principal Portal (`/admin`):**
   - Analytics overview (Enrollment, Staff, Attendance %, Fee Collected & Pending Dues in `₹`, Recharts charts)
   - Student Management CRUD + Search & Class/Section filtering
   - Teacher & Staff Management CRUD
   - Daily & Monthly Attendance Monitor + Absent Student Parent Call Alerts
   - Fee Management System (`₹`): Edit class-wise fee heads, collect fees (Cash/UPI/Bank Transfer), track dues, and print official A4 Fee Receipts
   - Website & Gallery CMS: Publish notices & upload campus images from disk or Image URL
   - Admission Enquiries CRM with status tags (`New`, `Called`, `Campus Visit Scheduled`, `Admitted`)
2. **Teacher Portal (`/teacher`):**
   - Mark Daily Attendance with `Present` / `Absent` / `Late` toggles + one-click **Mark All Present**
   - Post & manage subject-wise Daily Homework with due dates
   - Enter Exam Marks (`Unit Test`, `Half-Yearly`, `Annual Exam`) with automatic total, percentage & CBSE-style grading
   - Weekly Lecture Timetable viewer
3. **Student / Parent Portal (`/student`):**
   - Visual Monthly Attendance Calendar & overall percentage
   - Fee Ledger, Pending Dues & Printable Official A4 Fee Receipts
   - Daily Homework & School Notices feed
   - Official Printable A4 Progress Report Card
