# Engineering & Project Structure Rules

> **Golden Rule:** Always follow the exact folder structure and conventions defined here for both `backend/` and `frontend/`. Never introduce ad-hoc folder layouts or duplicate shared UI components.

---

## 1. Backend Rules (`backend/src/`)

### 1.1 Module-Based Folder Structure
Every domain feature lives inside `src/modules/<moduleName>/` with a consistent 5-file structure:

```text
backend/src/
├── config/          # Env config, DB, validator middleware
├── constants/       # Roles, enums, shared constants
├── middlewares/     # Auth (verifyJWT, authorizeRoles), errorHandler, upload
├── modules/
│   └── <moduleName>/
│       ├── <moduleName>.model.js
│       ├── <moduleName>.controller.js
│       ├── <moduleName>.service.js
│       ├── <moduleName>.validate.js
│       └── <moduleName>.route.js
├── seeders/         # Superadmin and initial seed scripts
├── services/        # Cross-cutting services (mail.service.js, image.service.js)
└── utils/           # ApiError, ApiResponse, asyncHandler, helpers
```

### 1.2 Backend Conventions
- **No Organization / Property Layers**: Do not add `organizationId` or `propertyId`. Connect domain records directly to `User` (`ownerId`, `userId`, `managerId`) and `ManagerAssignment`.
- **Thin Controllers**: Controllers only extract `req.user`, `req.body`, `req.params`, `req.query`, call the corresponding `*Service`, and return `new ApiResponse(...)` wrapped in `asyncHandler`.
- **Service Layer**: All business logic, access checks (`ownerId` + `ManagerAssignment`), and Mongoose transactions live in `*.service.js`. Throw `ApiError` for HTTP errors.
- **Validation Layer**: All request body, param, and query validations live in `*.validate.js` using `express-validator`, followed by the `validate` middleware in `*.route.js`.
- **Route Registration**: Mount all module routes in `src/app.routes.js`.

---

## 2. Frontend Rules (`frontend/src/`)

### 2.1 Feature-Based Folder Structure
Every feature lives inside `src/features/<featureName>/` following this exact structure:

```text
frontend/src/
├── app/             # store.js, App.jsx, main.jsx, index.css
├── assets/          # Static images, SVGs
├── components/      # Shared reusable UI components (Button, InputField, Modal, Card, etc.)
├── constants/       # App-wide constants, role labels, API endpoints
├── features/
│   └── <featureName>/
│       ├── components/           # Feature-specific UI components
│       ├── pages/                # Feature pages/screens
│       ├── hooks/                # Custom hooks for this feature
│       ├── services/             # API service functions using src/lib/api.js
│       ├── <featureName>Slice.js # Redux Toolkit slice
│       └── <featureName>Thunk.js # Redux Toolkit createAsyncThunk actions
├── lib/             # api.js (configured axios instance & interceptors)
├── routes/          # App routing and role-based protected routes
└── theme/           # Theme tokens / helpers
```

Example (`auth` feature):
```text
src/features/auth/
├── components/
├── pages/
├── hooks/
├── services/
├── authSlice.js
└── authThunk.js
```

### 2.2 Frontend Conventions
- **Reuse Shared UI Components**: Always use the pre-built components in `src/components/` (e.g., `Button`, `InputField`, `Select`, `Modal`, `Badge`, etc.). Do **not** create one-off raw `<button>` or `<input>` elements with repeated Tailwind classes inside feature pages when a shared component exists. If a new reusable UI primitive is needed, create it in `src/components/` first.
- **API & State Separation**:
  - Never call `axios` or `fetch` directly inside JSX components.
  - All HTTP requests must go through `src/lib/api.js` inside `features/<feature>/services/`.
  - Async state and API orchestration go through `<feature>Thunk.js` and `<feature>Slice.js` registered in `src/app/store.js`.
- **Consistent Styling**: Use Tailwind CSS utility classes and theme tokens consistently across all features.
