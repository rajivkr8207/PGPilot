# Tech Stack

## Backend (`backend/`)
- **Runtime**: Node.js (ES Modules — `"type": "module"`)
- **Framework**: Express (`express` v5)
- **Database & ODM**: MongoDB with Mongoose (`mongoose` v9)
- **Authentication & Security**:
  - `jsonwebtoken` (JWT access & refresh tokens)
  - `bcryptjs` (password hashing)
  - `helmet`, `cors`, `hpp`, `express-rate-limit`, `cookie-parser`
- **Validation**: `express-validator`, `zod`
- **Email / Mail**: `nodemailer`
- **File Uploads & Media**: `multer`, `@imagekit/nodejs`
- **Payments**: Razorpay REST API (via built-in `fetch`) + offline/manual payment recording (`cash`, `upi`, `bank_transfer`, `card`)
- **Caching / Real-time / Logging**: `ioredis` (optional), `winston`, `morgan`
- **Dev & Code Quality**: `nodemon`, `eslint`, `prettier`

---

## Frontend (`frontend/`)
- **Library & Build Tool**: React 19 + Vite (`@vitejs/plugin-react`)
- **State Management**: Redux Toolkit (`@reduxjs/toolkit`, `react-redux`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, `tailwindcss`)
- **Routing**: React Router (`react-router`)
- **Forms & Validation**: `react-hook-form`
- **HTTP Client**: `axios` (configured in `src/lib/api.js`)
- **Icons & Notifications**: `lucide-react`, `react-toastify`
- **Dev & Code Quality**: `eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`
