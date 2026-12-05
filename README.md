# Bandhon Noors v2

Bandhon Noors v2 is an ecommerce platform built to replace the brand's WordPress storefront. The Next.js storefront and web admin share a FastAPI backend with an Expo admin app. PostgreSQL stores product, customer, inventory, and order data.

## What it does

- **Storefront.** Customers can browse products and collections, choose product variants, manage their cart and wishlist, check out, and view their orders.
- **Store operations.** Staff can manage products, images, variants, stock, orders, and customer messages. The browser admin lives inside the Next.js app, and the mobile app provides day-to-day admin workflows.
- **Checkout and inventory.** The API checks stock and prices at checkout, records order items and inventory movements, and restores stock when an eligible order is cancelled.

The project is in development. The public source includes database migrations and an environment template. An admin walkthrough requires a provisioned admin account and sample products.

## Project structure

| Directory | Stack and responsibility |
| --- | --- |
| [frontend/](frontend/) | Next.js, React, TypeScript, and Tailwind CSS for the storefront and browser admin |
| [backend/](backend/) | FastAPI, Pydantic, SQLAlchemy, PostgreSQL, and Alembic for API routes, business rules, and database migrations |
| [admin-mobile/](admin-mobile/) | Expo, React Native, and TypeScript for the mobile admin |

For a code walkthrough, start with the [order service](backend/app/services/order_service.py). It locks the relevant stock rows during checkout and saves the order, stock changes, and inventory records in one database transaction. The [product editor service](backend/app/services/product_editor_service.py) is a second example. It coordinates product, variant, and media changes from one admin form.

## Local development

Use Python 3.13 or 3.14, Node.js 22 with npm, and PostgreSQL. Clone the repository and open a terminal in its root.

### Start the API

Create an empty PostgreSQL database named `bandhon_noors` and use a local database account with permission to create tables in it. Copy [backend/.env.example](backend/.env.example) to `backend/.env` and set the following local values. Replace the database username, password, and signing secret with your own values.

```dotenv
DATABASE_URL=postgresql+psycopg://YOUR_DB_USER:YOUR_DB_PASSWORD@127.0.0.1:5432/bandhon_noors
SECRET_KEY=YOUR_LOCAL_RANDOM_SECRET
ENVIRONMENT=local
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ORIGINS=http://localhost:3000
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://127.0.0.1:8000
SSLCOMMERZ_IS_SANDBOX=true
```

Email and payment credentials are optional for the basic local setup. Keep real credentials in your environment.

```sh
cd backend
python -m venv .venv
```

Activate the virtual environment with `source .venv/bin/activate` on macOS or Linux, or `.\.venv\Scripts\Activate.ps1` in PowerShell. From `backend/`, install the package, apply migrations, and run the API.

```sh
python -m pip install -e .
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```

Open [API health](http://127.0.0.1:8000/health) to check that the server started and [API docs](http://127.0.0.1:8000/docs) to explore the routes in local mode. A freshly migrated database needs sample products for a storefront or checkout walkthrough.

### Start the storefront and web admin

In a second terminal at the repository root, run the following commands.

```sh
cd frontend
npm ci
npm run dev
```

Open [the storefront](http://localhost:3000) or [the web admin](http://localhost:3000/admin). The frontend uses `http://127.0.0.1:8000` by default. For a different local backend address, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local`.

### Start the mobile admin

Set `EXPO_PUBLIC_API_URL` in `admin-mobile/.env.local` to the API address reachable from your emulator or device. The API host must also be in `ALLOWED_HOSTS`. From the repository root, run the following commands.

```sh
cd admin-mobile
npm ci
npm start
```

Sign in with a provisioned admin account. From either JavaScript app directory, run `npm run lint` to check its source.
