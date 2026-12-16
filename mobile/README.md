# Lotus Convent School — Official Android Mobile App (Expo / React Native)

Official Android & Mobile ERP application for **Lotus Convent School** (*255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, UP - 203207*), built with **React Native**, **Expo Router (TypeScript)**, and **Expo SDK 58**.

This app connects **100% live** to the school's Express + MongoDB Atlas backend (`https://lotusconventschool.vercel.app/api`). Every fee payment, attendance entry, homework post, exam mark sheet, behaviour report, notice circular, and admission enquiry syncs immediately between the Web ERP and Mobile App.

---

## Key Features by Portal

- **Public & Auth Flow**
  - Branded Splash / Welcome screen with the official Lotus Convent School crest
  - Unified Login supporting Email, Admission No., or Employee ID with encrypted `expo-secure-store` JWT persistence and quick demo role access
  - School Info & Admissions screen with click-to-call helpline (`+91 98110 20327`), Google Maps directions, live circulars, and direct Admission Enquiry submission into the Admin CRM
- **Principal / Super Admin Portal**
  - Live Dashboard KPIs (Total Students, Teaching Staff, Today's Attendance %, Fee Collected ₹, Pending Dues ₹, New Enquiries)
  - Student Directory & Fee Desk with Class (`Nursery`–`Class 8`) search/filter, dues status, live Cash/UPI/Bank fee collection, and shareable Fee Receipts
  - Notices & Admissions CRM manager (publish/delete circulars and update lead statuses)
- **Teacher Portal**
  - Daily schedule & class statistics
  - 1-tap Class Attendance roster (`Present` / `Absent` / `Late` + **Mark All Present**)
  - Daily Homework publisher, Exam Marks entry (auto-calculates Total, Percentage & CBSE Grade), and Term-wise Behaviour & Conduct evaluation
- **Student / Parent Portal**
  - Parent Quick Hub on the home screen displaying Attendance %, Fee Receipt access, Homework, Exam Result, Academic Report, and Behaviour & Conduct Report
  - Monthly attendance calendar log, full Report Card viewer/share, Behaviour Report viewer/share, and itemized Fee Receipts viewer/share

---

## Folder Structure

```text
mobile/
├── assets/                   # Official LCS crest, adaptive icon, splash & favicon PNGs
├── src/
│   ├── app/
│   │   ├── _layout.tsx       # Root Stack + SafeAreaProvider + AuthProvider
│   │   ├── index.tsx         # Welcome / Splash & session auto-resume
│   │   ├── login.tsx         # Unified Role-Based Login + Demo Quick Fill
│   │   ├── school-info.tsx   # Campus info, helpline, Google Maps & Enquiry form
│   │   ├── (admin)/          # Principal / Super Admin 4-tab portal
│   │   ├── (teacher)/        # Teacher 4-tab portal
│   │   └── (student)/        # Student / Parent 4-tab portal
│   ├── components/           # Shared headers, cards, receipt modal, option picker
│   ├── constants/school.ts   # Brand colors, Nursery–Class 8 list, INR & grade helpers
│   ├── context/AuthContext.tsx
│   ├── hooks/usePortalBackHandler.ts
│   ├── services/api.ts       # Centralized fetch client + SecureStore JWT & 401 guard
│   └── types/index.ts        # Shared TypeScript API contracts
├── .env                      # Live EXPO_PUBLIC_API_URL
├── .env.example
├── app.json                  # Android package com.lotusconventschool.erp & plugins
├── eas.json                  # Cloud APK (preview) and Play Store AAB (production) profiles
└── package.json
```

---

## 1. Environment Variables

Ensure `mobile/.env` contains your live API base URL:

```env
EXPO_PUBLIC_API_URL=https://lotusconventschool.vercel.app/api
```

> **Testing against a local Express server?** Replace the URL with your computer's LAN IPv4 address on the same Wi-Fi network, e.g. `http://192.168.1.10:5000/api` (do not use `localhost`, as `localhost` on a phone refers to the phone itself). Restart Expo after changing `.env`.

---

## 2. Run Immediately on Android Phone via Expo Go

Zero Android Studio installation required:

1. Install the **Expo Go** app from Google Play Store on your Android phone.
2. Navigate into `/mobile` and start the Metro bundler:

```bash
cd mobile
npx expo start
```

3. Scan the terminal QR code with **Expo Go** on Android (ensure your PC and phone are on the same Wi-Fi, or run `npx expo start --tunnel` if on separate networks).

---

## 3. Cloud Builds with EAS (Zero Android Studio)

All native `.apk` and `.aab` builds run on Expo's cloud servers via `eas-cli`.

### Step A: Authenticate with Expo
```bash
npx eas-cli@latest login
```
*(If deploying under a new Expo account for the first time, run `npx eas-cli@latest init` inside `mobile/` to link your project ID automatically.)*

### Step B: Build a Shareable Android `.apk` (Direct Phone Install / Testing)
```bash
cd mobile
npx eas-cli@latest build -p android --profile preview
```
When the cloud build completes (~10–15 minutes), Expo gives you a QR code and direct `.apk` download URL to install on any Android device.

### Step C: Build Google Play Store `.aab` (Production Release)
```bash
cd mobile
npx eas-cli@latest build -p android --profile production
```
Download the generated `.aab` bundle from your Expo dashboard and upload it to Google Play Console.

---

## 4. Replacing App Icon & Splash Screen

Current icon assets in `mobile/assets/` are already generated from the official Lotus Convent School crest (`LCS Logo.png`). If you ever want to update them cleanly:

1. Replace the image files inside `mobile/assets/` keeping the same filenames:
   - `icon.png` — `1024x1024 px` PNG (launcher icon)
   - `android-icon-foreground.png` — `1024x1024 px` PNG (Android adaptive foreground; keep the crest inside the center 66% safe circle so rounded masks never clip petals or lettering)
   - `android-icon-background.png` — `1024x1024 px` PNG (solid `#FFFFFF` or Navy background layer)
   - `splash-icon.png` — `1024x1024 px` PNG (centered logo shown on `#0F2152` Navy splash screen)
   - `lcs-logo.png` — `512x512 px` PNG (in-app header crest & official fee receipt letterhead)
   - `favicon.png` — `64x64 px` PNG
2. Restart Metro with cleared cache (`npx expo start -c`) or trigger a new `eas build`.

---

## 5. Verification & Typecheck Commands

```bash
cd mobile
npx tsc --noEmit
npx expo-doctor
```

---

## Demo Accounts (Synced with MongoDB Atlas)

- **Principal / Admin:** `principal@lotusconventschool.in` / `Lotus@Admin2026`
- **Teacher (Anita Verma):** `anita.verma@lotusconventschool.in` / `Lotus@Teacher2026`
- **Student / Parent (Class 8):** `LCS-2026-041` / `Lotus@Student2026`
