# Fiji — Architecture Overview

Volunteer/org management app. Two services: Next.js frontend, FastAPI backend. Both run on Google Cloud Run. Firebase handles auth + storage; Firestore is the database; Mailgun sends email.

## Diagram

```mermaid
flowchart TB
    subgraph Client["Browser"]
        UI[Next.js App Router pages\nAuthContext, apiClient.ts]
    end

    subgraph FirebaseClient["Firebase (client SDK)"]
        FBAuth[Firebase Auth\nemail/password sign-in]
    end

    subgraph CloudRunFE["Cloud Run: fiji-frontend-service"]
        Next[Next.js server\nSSR + 2 proxy API routes\n/api/organization, /api/organization/public]
    end

    subgraph CloudRunBE["Cloud Run: fiji-backend-service"]
        FastAPI[FastAPI app\nmain.py]
        AuthDep[dependencies/auth.py\nverify Firebase ID token\nissue/verify backend JWT session]
        RBAC[dependencies/rbac.py\npermission checks]
        Routers[routers/*\nauth, users, roles, events,\nworking_groups, donations,\nassignments, reports, invitations,\ntwo_factor, organization, uploads]
        EmailSvc[services/email_service.py]
        SessionSvc[services/session_service.py\nJWT session tokens]
        TwoFASvc[services/two_factor_service.py]
    end

    subgraph GCP["Google Cloud"]
        Firestore[(Cloud Firestore\nusers, roles, assignments,\nevents, workingGroups, donations,\ninvitations, organization,\ntwoFactorCodes, trustedDevices)]
        FBStorage[(Firebase Storage\nprofile pics, org logos)]
        FBAdmin[Firebase Admin SDK\nID token verification]
        SecretMgr[Secret Manager\ndependency present, unused]
        ArtifactReg[Artifact Registry\nbackend/frontend images]
        CloudBuild[Cloud Build\ncloudbuild.yaml CI/CD]
    end

    Mailgun[[Mailgun API\ninvite/2FA emails]]

    UI -->|email/password| FBAuth
    FBAuth -->|ID token| UI
    UI -->|fetch w/ Bearer token| Next
    UI -->|fetch w/ Bearer token\nNEXT_PUBLIC_BACKEND_URL| FastAPI
    Next -->|proxy fetch| FastAPI

    FastAPI --> AuthDep --> FBAdmin
    AuthDep --> SessionSvc --> Firestore
    AuthDep --> RBAC --> Firestore
    Routers --> Firestore
    Routers -->|uploads| FBStorage
    Routers -->|invites, 2FA codes| EmailSvc
    EmailSvc --> Mailgun
    Routers --> TwoFASvc --> Firestore
    FBAdmin --> Firestore
    FastAPI -.optional.-> SecretMgr

    CloudBuild -->|test, build, push| ArtifactReg
    ArtifactReg -->|deploy| CloudRunFE
    ArtifactReg -->|deploy| CloudRunBE

    subgraph Offline["Local/offline dev"]
        JSONSeed[backend/*_data.json\nusers, events, assignments, wg\nseed/backup files]
        UtilScripts[backend/utils/*.py\ncreate-admin-user, create-role,\nfirestore_backup_restore, etc.]
    end
    UtilScripts -.manage.-> Firestore
    JSONSeed -.seed/backup.-> Firestore
```

## Components

### Frontend (`frontend/`)
- Next.js (App Router), deployed to Cloud Run as `fiji-frontend-service`.
- Firebase client SDK (`src/lib/firebaseConfig.ts`) handles only Auth (email/password sign-in) — returns a Firebase ID token.
- `AuthContext.tsx` holds the signed-in user and token; `apiClient.ts` attaches the token as `Authorization: Bearer` on every call to the backend (`NEXT_PUBLIC_BACKEND_URL`).
- Two Next.js route handlers (`src/app/api/organization/*`) act as thin server-side proxies to the backend — same auth-header passthrough, used so the browser doesn't need the backend origin for those two calls.
- `NEXT_PUBLIC_*` env vars (Firebase config, backend URL) are baked into the client bundle at **build time** via Docker `--build-arg`.

### Backend (`backend/`)
- FastAPI app (`main.py`), deployed to Cloud Run as `fiji-backend-service`.
- Firebase Admin SDK initializes on startup (`lifespan`) using Application Default Credentials (falls back to `GOOGLE_APPLICATION_CREDENTIALS` key file). Produces the async Firestore client stored on `app.state.db`.
- Auth flow: client sends Firebase ID token → `get_firebase_user` verifies it against Firebase Admin → backend issues its own JWT session token (`services/session_service.py`, HS256, `python-jose`) → subsequent requests authenticate via that session token (`get_current_session_user_with_rbac`), which also loads the user's roles/privileges from Firestore and caches them on the request.
- RBAC (`dependencies/rbac.py`): role + resource/action privilege model, with a `sysadmin` bypass; working-group assignments grant implicit view privileges.
- 2FA (`services/two_factor_service.py`): email-code based, codes + trusted devices stored in Firestore, expiry/attempt limits configurable via env.
- File uploads (`routers/uploads.py`): Pillow validates/resizes images, stores to Firebase Storage.
- Email (`services/email_service.py`): despite `sendgrid` being a declared dependency, the actual implementation calls the **Mailgun** HTTP API directly via `requests`. Used for invitations and 2FA codes.
- CORS origins restricted via `CORS_ALLOWED_ORIGINS` env var (set per-environment at Cloud Run deploy time).

### Data
- **Cloud Firestore** is the single system of record: `users`, `roles`, `assignments`, `events`, `workingGroups`, `donations`, `invitations`, `organization`, `twoFactorCodes`, `trustedDevices`.
- **Firebase Storage** holds binary assets (profile pictures, org logos) referenced by Firestore docs.
- `backend/utils/*.py` are one-off/admin CLI scripts (create admin user, create role, seed/backup Firestore) run locally against the real or a target Firestore project — not part of the request path.
- `backend/*_data.json` files (`events_data.json`, `users_data.json`, `wg_data.json`, `assignments_data.json`) are local seed/backup snapshots, not live storage.

### CI/CD & Cloud infra
- `cloudbuild.yaml`: single pipeline, two halves.
  - Backend: installs deps with `uv`, runs pytest (non-blocking — noted as currently broken), builds Docker image, pushes to Artifact Registry, deploys to Cloud Run with `GOOGLE_CLOUD_PROJECT` and `CORS_ALLOWED_ORIGINS` env vars.
  - Frontend: builds Docker image with Firebase/public config baked in as build args, pushes, deploys to Cloud Run (no runtime env vars needed — already inlined).
  - Both Cloud Run services currently deploy with `--allow-unauthenticated`.
- Region: `asia-southeast1`. Project id placeholder: `fiji-volunteer-app`.
- `google-cloud-secret-manager` is a backend dependency but no code path in `main.py`/`dependencies` currently reads from it — likely intended for future secret retrieval (API keys etc.) rather than active today.

## Notable mismatches / things to flag
- `sendgrid` is declared in `pyproject.toml` but unused; real email provider is Mailgun (`email_service.py`). Dead dependency.
- No Firestore emulator or local-only datastore config found — local dev talks to a real Firebase/Firestore project via ADC or a service-account key.

## Tool / library / cloud service purpose reference

### Cloud infrastructure (GCP)
| Item | Purpose |
|---|---|
| Cloud Run (`fiji-backend-service`) | Hosts the FastAPI container. Scales to zero, HTTPS endpoint, `$PORT` injected. |
| Cloud Run (`fiji-frontend-service`) | Hosts the Next.js container (SSR + static). |
| Cloud Build (`cloudbuild.yaml`) | CI/CD pipeline: test, build Docker images, push, deploy. Triggered on commit/build trigger. |
| Artifact Registry | Stores built backend/frontend Docker images (tagged by commit SHA + `latest`). |
| Secret Manager (`google-cloud-secret-manager` dep) | Present for storing secrets (API keys, etc.) outside env vars. Not currently read anywhere in backend code — declared but unused today. |
| Firebase Admin SDK (`firebase-admin`) | Server-side: verifies Firebase ID tokens, talks to Firestore/Storage with elevated privileges, uses Application Default Credentials. |
| Firebase Auth (client, `firebase` npm pkg) | Browser-side sign-in (email/password), issues the ID token the frontend sends to the backend. |
| Cloud Firestore | Primary database — all app entities (users, roles, events, donations, etc.) as documents/collections. |
| Firebase Storage | Binary object storage — profile pictures, org logos uploaded via `/uploads`. |
| Mailgun (external SaaS, not GCP) | Transactional email — invitations, 2FA codes. Called directly via HTTP (`requests`), no SDK. |

### Backend libraries (`backend/pyproject.toml`)
| Library | Purpose |
|---|---|
| `fastapi` | Web framework — routes, dependency injection, request/response validation. |
| `uvicorn[standard]` | ASGI server that runs the FastAPI app in the container. |
| `firebase-admin` | Server SDK for Firebase Auth token verification + Firestore + Storage access. |
| `pydantic` / `pydantic-settings` | Request/response/model validation and settings management. |
| `google-cloud-firestore` | Low-level Firestore client (used under firebase-admin and directly for async client). |
| `google-auth` | Underlying Google credential handling (ADC, service accounts). |
| `python-jose[cryptography]` | Signs/verifies the backend's own JWT session tokens (`session_service.py`). |
| `passlib[bcrypt]` | Password hashing (where backend handles credentials directly, e.g. admin scripts). |
| `itsdangerous` | Token/signature utility, available for signed tokens/cookies. |
| `python-multipart` | Parses multipart form data — needed for file upload endpoints. |
| `sendgrid` | Declared but unused — email actually sent via Mailgun HTTP API, not this SDK. Dead dependency. |
| `pyjwt` | JWT encode/decode (overlaps with `python-jose`; check which is actually used where). |
| `google-cloud-secret-manager` | Client for GCP Secret Manager — present, not wired into any code path yet. |
| `python-dateutil` | Date parsing/arithmetic (recurring events, rrule-adjacent logic). |
| `pillow` | Image decoding/resizing/format conversion for uploaded profile pics/logos. |
| `requests` | Synchronous HTTP client — used to call the Mailgun API. |
| `email-validator` | Validates email format in Pydantic models. |
| `python-dotenv` | Loads `.env` file into process env for local dev. |
| `httpx`, `pytest`, `pytest-mock` (dev) | Test HTTP client and test runner/mocking for the pytest suite. |

### Frontend libraries (`frontend/package.json`)
| Library | Purpose |
|---|---|
| `next` | React framework — App Router, SSR, API routes, build/deploy target. |
| `react` / `react-dom` | UI rendering library. |
| `firebase` | Client SDK — only `firebase/auth` is used, for sign-in and obtaining ID tokens. |
| `@tanstack/react-table` | Headless table logic for admin/list views (users, donations, events tables). |
| `chart.js` / `react-chartjs-2` | Charts for reports/dashboard visualizations. |
| `date-fns` | Date formatting/manipulation in the UI. |
| `rrule` | Recurrence rule parsing — recurring events support. |
| `tippy.js` / `@tippyjs/react` | Tooltips/popovers in the UI. |
| `react-hot-toast` | Toast notifications for success/error feedback. |
| `geist` | Font package (Vercel's Geist typeface) for styling. |
| `tailwindcss` / `@tailwindcss/postcss` | Utility-first CSS styling pipeline. |
| `eslint` / `eslint-config-next` | Linting. |
| `jest`, `ts-jest`, `jest-environment-jsdom`, `@testing-library/*` | Unit/component test stack. |
| `typescript`, `@types/*` | Type checking and type definitions. |

### Backend internal modules
| Module | Purpose |
|---|---|
| `dependencies/auth.py` | FastAPI dependencies: verify Firebase ID token, verify backend session token, attach RBAC user to request. |
| `dependencies/database.py` | Hands out the shared Firestore `AsyncClient` from `app.state.db`. |
| `dependencies/rbac.py` | `RBACUser` model + `has_permission` check used to gate endpoints. |
| `services/session_service.py` | Issues/verifies the backend-signed JWT session token; updates `lastLoginAt`. |
| `services/two_factor_service.py` | Generates/validates 2FA codes, manages trusted-device records. |
| `services/email_service.py` | Wraps Mailgun HTTP API for sending invite/2FA emails. |
| `routers/*.py` | One router per domain resource (auth, users, roles, events, working_groups, donations, assignments, reports, invitations, two_factor, organization, uploads) — each owns its own Firestore reads/writes and permission checks. |
| `backend/utils/*.py` | Standalone admin/maintenance scripts (create admin user/role/invitation, Firestore backup/restore, orphan cleanup) — run manually, not part of the API. |

### Frontend internal modules
| Module | Purpose |
|---|---|
| `src/lib/firebaseConfig.ts` | Initializes the Firebase client app + exports `auth` for sign-in. |
| `src/lib/apiClient.ts` | Shared fetch wrapper — attaches bearer token, normalizes error/response shape for all backend calls. |
| `src/lib/deviceFingerprint.ts` | Generates a device fingerprint, sent to backend 2FA/trusted-device logic. |
| `src/lib/materialIcons.ts` | Icon name/mapping helper for UI components. |
| `src/context/AuthContext.tsx` | React context holding signed-in user + token, exposed app-wide via provider. |
| `src/app/api/organization/*` | Server-side proxy routes forwarding org-settings requests to the backend. |
