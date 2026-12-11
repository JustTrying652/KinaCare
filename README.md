# MamaCare

> Every antenatal visit, right on track.

MamaCare is a maternal health web app for Kenya. A mother enters her due date and gets a personalised schedule of her eight antenatal visits. She can book each one at a health facility, check whether a symptom needs urgent care, and save for delivery through a shareable M-Pesa fund. Clinics get their own workspace to confirm, reschedule and complete visits.


## Screenshots

| | |
|---|---|
| ![Landing page](docs/screenshots/01-landing.png) | ![Sign up](docs/screenshots/02-register.png) |
| ![My journey](docs/screenshots/03-journey.png) | ![Appointments](docs/screenshots/04-appointments.png) |
| ![Danger signs](docs/screenshots/05-danger-signs.png) | ![Delivery fund](docs/screenshots/06-delivery-fund.png) |
| ![Provider queue](docs/screenshots/07-provider-queue.png) | ![M-Pesa prompt on a phone](docs/screenshots/08-mpesa-prompt.png) |

## The problem

Antenatal care protects mothers and babies, but most women in Kenya do not complete the recommended eight visits. In the 2022 Demographic and Health Survey only 4% did, and the 2025–26 Mini DHS puts the figure at about 9.5%. Cost is one of the barriers, and many mothers also lack a simple way to know when each visit is due, book it, and plan for delivery expenses.

Sources: [KDHS 2022](https://www.knbs.or.ke/reports/kdhs-2022/) · [2025–26 Kenya Mini DHS, as reported by the Nation](https://nation.africa/kenya/health/fewer-mothers-die-but-fewer-families-sleep-under-nets-new-survey-shows-11202336)

## The solution

MamaCare puts three things in one place:

1. **A guided journey.** The due date becomes a schedule of eight visits, a week count and a trimester.
2. **Booking that works both ways.** A mother requests a visit, and the clinic confirms it or proposes another date, which she accepts or declines.
3. **A community delivery fund.** A mother sets a goal and shares a link, and family and friends contribute by M-Pesa STK Push.

## Features

**Mothers**
- Register, log in, and enter a due date (or the first day of the last period)
- Week by week progress, trimester, and a timeline of the eight antenatal visits
- Book a visit at a facility, optionally linked to a specific antenatal visit
- Accept or decline the clinic's proposed date, reschedule, or cancel
- Rule based danger sign check with clear advice and emergency numbers
- Delivery fund: set a goal, share by link or WhatsApp, see contributions live

**Clinic staff (providers)**
- Queue limited to their own facility, with summary tiles
- Search by name or phone, filter by status and date, sort
- Confirm, propose a new date, mark completed or no show, cancel
- Completing a linked antenatal visit ticks it off in the mother's journey automatically
- Every change is recorded in an audit trail with who did it

**Administrators**
- Django admin to create provider accounts and link them to a facility

**Anyone with the link**
- Public fund page: see progress and contribute with M-Pesa, with no account needed

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Bootstrap grid and utilities, custom CSS design system |
| Backend | Python, Django, Django REST Framework |
| Auth | JWT (SimpleJWT) with role based permissions: mother, provider, admin |
| Database | SQLite (development); PostgreSQL-ready |
| Payments | Safaricom Daraja API (M-Pesa Express / STK Push) |
| Tooling | Git and GitHub, Postman, VS Code, ngrok for local callbacks |

## Architecture

```mermaid
flowchart LR
    A["React + Vite app"] -- "JSON over HTTP, JWT" --> B["Django REST Framework API"]
    B --> C[("Database")]
    B -- "STK Push request" --> D["Safaricom Daraja"]
    D -- "payment result" --> E["Public URL (tunnel)"]
    E --> B
    F["Family and friends"] -- "public fund link" --> A
```

### Data model

```mermaid
erDiagram
    USER ||--o| PREGNANCY_PROFILE : has
    PREGNANCY_PROFILE ||--|{ ANC_CONTACT : schedules
    USER ||--o{ APPOINTMENT : books
    FACILITY ||--o{ APPOINTMENT : hosts
    ANC_CONTACT ||--o{ APPOINTMENT : "linked to"
    APPOINTMENT ||--o{ APPOINTMENT_EVENT : "audit trail"
    USER ||--o| FACILITY_STAFF : "works at"
    FACILITY ||--o{ FACILITY_STAFF : employs
    USER ||--o{ DANGER_CHECK : runs
    USER ||--o| DELIVERY_FUND : owns
    DELIVERY_FUND ||--o{ TRANSACTION : receives
```

### Appointment lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> confirmed
    pending --> reschedule_requested
    pending --> cancelled
    confirmed --> completed
    confirmed --> no_show
    confirmed --> reschedule_requested
    confirmed --> cancelled
    reschedule_requested --> pending
    reschedule_requested --> confirmed
    reschedule_requested --> cancelled
```

## Project structure

```
backend/
  requirements.txt
  kinacare/                  Django project root (manage.py)
    config/                  settings, urls
    accounts/                custom user, roles, JWT auth endpoints
    pregnancy/               due date, antenatal schedule, danger sign rules
    facilities/              facilities, staff to facility link
    appointments/            booking, propose/accept/reject, audit trail
    payments/                Daraja client, delivery fund, transactions, callback
frontend/
  src/
    api/                     single API client (token refresh, error handling)
    context/                 auth state
    components/              layouts, sidebar, forms, cards
    pages/                   one file per screen
    styles/                  design tokens, layout, page styles
```

## Getting started

**You need:** Python 3.12 or newer, Node.js (current LTS), Git.

### 1. Backend

```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd kinacare
Copy-Item .env.example .env
```

On macOS or Linux use `python3 -m venv venv`, `source venv/bin/activate` and `cp .env.example .env`.

Generate a secret key and paste it into `.env` as `DJANGO_SECRET_KEY`:

```powershell
python -c "from django.core.management.utils import get_random_secret_key as g; print(g())"
```

Then create the database, load the demo data and start the server:

```powershell
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

The API runs at `http://127.0.0.1:8000`. To create more provider accounts, run `python manage.py createsuperuser`, open `/admin/`, add a user with the role `provider`, and link it to a facility under **Facility staff**.

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### Demo accounts

`seed_demo` creates sample data relative to today's date. All demo accounts use the password `MamaCare-Demo-2026`.

| Username | Role | What to look at |
|---|---|---|
| `demo.amina` | Mother, week 20 | Journey, bookings, delivery fund |
| `demo.jane` | Mother, week 34 | A confirmed visit today |
| `demo.mercy` | Mother, week 12 | A request waiting for the clinic |
| `demo.grace` | Mother, week 27 | A proposed date awaiting her answer |
| `demo.lucy` | Mother, week 8 | A no show, and a request at another clinic |
| `demo.nurse` | Provider (Green Valley) | The appointment queue |

Run `python manage.py seed_demo --reset` to rebuild the demo data. It only touches accounts whose usernames start with `demo.`. All data is synthetic.

## Environment variables

Backend (`backend/kinacare/.env`):

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | Django secret key |
| `DJANGO_DEBUG` | `True` in development |
| `DJANGO_ALLOWED_HOSTS` | Comma separated hosts. Add your tunnel host for M-Pesa callbacks |
| `CORS_ALLOWED_ORIGINS` | Frontend origin, `http://localhost:5173` by default |
| `MPESA_ENVIRONMENT` | `sandbox` or `production` |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET` | From your Daraja app |
| `MPESA_SHORTCODE`, `MPESA_PASSKEY` | Daraja shortcode and passkey (sandbox values from the Daraja portal) |
| `MPESA_CALLBACK_BASE_URL` | Public HTTPS address of the backend, no trailing slash |
| `MPESA_CALLBACK_SECRET` | Random string added to the callback URL |

Frontend (`frontend/.env`): `VITE_API_URL=http://127.0.0.1:8000/api`

## M-Pesa integration

The delivery fund uses the Daraja **STK Push** flow:

1. A contributor enters a phone number and amount. The backend creates a `pending` transaction and sends the STK Push request.
2. The contributor gets a prompt on their phone and enters their M-Pesa PIN.
3. Safaricom posts the result to `/api/payments/callback/<secret>/`. The handler updates the transaction once, and ignores repeat deliveries.
4. If no callback arrives, the status endpoint asks Daraja directly after about 25 seconds (rate-limited).
5. The page polls for the result and shows success with the M-Pesa receipt.

**Sandbox setup**

1. Create an app on the [Daraja portal](https://developer.safaricom.co.ke) and copy the sandbox credentials into `.env`.
2. Start a tunnel: `ngrok http 8000`. Put its HTTPS address in `MPESA_CALLBACK_BASE_URL` and its host in `DJANGO_ALLOWED_HOSTS`, then restart the server.
3. Check the connection with a real phone: `python manage.py mpesa_check --phone 07XXXXXXXX --wait`.
4. For demos when no callback arrives, `python manage.py simulate_callback <CheckoutRequestID>` sends a clearly marked simulated callback (receipt starts with `SIM`) to the real callback endpoint. It refuses to run in production.

**Status:** the STK Push request and phone prompt are verified on the Daraja sandbox. Going live needs Safaricom approval and a real shortcode. Paying money out to mothers is not built.

## API overview

All endpoints are under `/api/` and need a JWT unless marked public.

| Area | Endpoint | Who | Purpose |
|---|---|---|---|
| Auth | `POST auth/register/` | Public | Create a mother account |
| | `POST auth/login/`, `POST auth/refresh/` | Public | Get and refresh tokens |
| | `GET/PATCH auth/me/` | Any user | Own profile |
| Pregnancy | `GET/POST/PATCH pregnancy/profile/` | Mother | Due date and progress |
| | `GET pregnancy/contacts/`, `PATCH pregnancy/contacts/<id>/` | Mother | The eight visits |
| | `GET pregnancy/danger-signs/`, `POST pregnancy/danger-check/` | Mother | Safety checklist |
| Facilities | `GET facilities/?search=` | Any user | Active facilities |
| Appointments | `GET/POST appointments/` | Role scoped | List (filters, pagination) and book |
| | `GET appointments/<id>/` | Owner or staff | Detail with audit trail |
| | `POST appointments/<id>/cancel/` | Mother or staff | Cancel |
| | `POST appointments/<id>/reschedule/` | Mother | Move a booking |
| | `POST appointments/<id>/accept/`, `.../reject/` | Mother | Answer a proposed date |
| | `POST appointments/<id>/status/`, `.../propose/` | Provider or admin | Confirm, complete, no-show, propose |
| Payments | `GET/POST/PATCH payments/fund/` | Mother | Delivery fund goal |
| | `GET payments/fund/transactions/` | Mother | Contributions |
| | `GET payments/public/<token>/` | Public | Fund progress |
| | `POST payments/public/<token>/contribute/` | Public | Start an STK Push (rate-limited) |
| | `GET payments/public/<token>/status/<checkout_id>/` | Public | Poll the result |
| | `POST payments/callback/<secret>/` | Safaricom | Payment result |

## Business rules

- A facility takes at most 20 active appointments per day, and a mother can have only one active request per facility and date.
- Status changes follow the lifecycle diagram above, and past appointments cannot be cancelled.
- A proposed date must be in the future, and the capacity check runs again when she accepts.
- Completing an antenatal appointment linked to a visit marks that visit as attended.
- The eight target weeks (12, 20, 26, 30, 34, 36, 38, 40) follow the WHO eight contact model and are defined in one place, `pregnancy/rules.py`.
- Danger signs are classified as *emergency* or *urgent* on the server. The classification errs on the side of sending a mother to a facility.

## Security and privacy

- Public sign up can only create mothers. Providers are created by an administrator, so nobody can self register as clinic staff.
- Each role only sees its own data: mothers see their own records, providers only their facility's appointments, and anything else returns 404.
- JWT access tokens last 30 minutes and refresh tokens 7 days, with refresh handled in the API client.
- The payment callback URL contains a secret that is compared in constant time. Callbacks are idempotent and the paid amount is checked against the expected amount.
- The public contribution endpoint is rate limited, and the public fund page shows only the mother's first name and contributors' chosen names.
- Secrets live in `.env`, which is git-ignored. Demo data is synthetic.

## Testing

Tested manually end to end in Postman and in the browser for the mother, provider and admin roles. **Automated tests are not written yet.** The next step is Django `APITestCase` coverage for authentication, appointment transitions and callback idempotency.

## Limitations and roadmap

- Automated tests
- SMS and in app reminders, and notifications when a clinic proposes a date
- Mother payouts from the delivery fund (needs M-Pesa B2C and regulatory arrangements with a licensed partner)
- Going live on M-Pesa (Safaricom approval and a real shortcode)
- Verify the antenatal schedule against the Ministry of Health guideline, and have a clinician review the danger-sign list, before any real use
- A review against the Kenya Data Protection Act before storing real health data
- Swahili interface, and a lighter low bandwidth experience

## Target market and business model (hypotheses, not yet validated)

- **Users:** expectant mothers and the clinics that serve them, starting with a small number of facilities.
- **Possible revenue:** a monthly subscription from clinics for the provider workspace, and a small fee on fund contributions.
- **Next validation step:** talk to clinic staff and mothers about whether scheduling and cost planning are the problems they feel most.

## Medical disclaimer

MamaCare is an educational guide that follows the WHO eight contact antenatal model adopted by Kenya's Ministry of Health. It does not replace a health worker, and the danger sign checklist is an estimate, not a diagnosis. If you feel unwell, go to your nearest health facility immediately. In an emergency call 999 or 112.