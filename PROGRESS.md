# Project progress

## Phase 1 — Setup, data models, seed data, role login

### Done

- Added a Node 24 LTS Codespaces container and npm workspaces for the React/Vite/Tailwind client and Express server.
- Added MongoDB models for users, companies, products, purchases, FAQs, chats, tickets, and contact logs.
- Added fictional seed data for two companies, six products, 25 FAQs, three customers, purchases, and admin/agent demo accounts. Seed uses upserts and does not clear collections.
- Added password hashing with Node's built-in scrypt, JWT login, current-user endpoint, and role middleware.
- Added `.env.example` and Git-ignored local environment files.

## Phase 2 — Website catalog, purchases, policies

### Done

- Added company and product listings with company filtering.
- Added each customer's own purchase list, scoped on the server by the logged-in customer ID.
- Added plain-text company and product policy downloads.

## Phase 3 — Gemini chatbot

### Done

- Added the Google GenAI SDK on the server and an authenticated support chat UI.
- Sends only the selected company policy, product details, matching FAQs, and recent chat turns to the model.
- Keeps the API key on the server and reads `GEMINI_MODEL` from the environment. Current default: `gemini-3.8-flash`.
- Routes human requests, complaints, refund/payment problems, and missing answers to ticket escalation. API failures offer a human ticket.

## Phase 4 — Escalation, tickets, agent dashboard

### Done

- Added customer support tickets with a model-generated summary for chatbot escalations.
- Added a human ticket option when the assistant API is unavailable.
- Added customer callback requests as agent call-list tasks; the app does not place calls.
- Added agent ticket review, assignment, status updates, and call task completion.

## Phase 5 — Follow-ups, call list, email outbox

### Done

- Added selectable-date follow-up runs for active subscriptions expiring the following day and one-time purchases up through the selected date.
- Subscription follow-ups use the product's configured renewal discount; the seeded subscription products have a 10% discount.
- Added one call task and one saved email per eligible purchase/kind. Stable deduplication keys prevent repeat records.
- Follow-ups skip opted-out customers. Emails are saved to the admin outbox; they are never sent.

## Phase 6 — Solicitation and mystery checks

### Done

- Added separate relevant-offer consent and an admin run action that saves one offer per customer/company only for opted-in, non-opted-out customers.
- Added internal mystery checks that use company-scoped data, display the assistant reply, record the admin's score, and do not open customer tickets.
- Added contact preference controls and admin review of saved offer and mystery records.

## Phase 7 — Mobile polish, README, deployment

### Done

- Added responsive layouts for customer, agent, and admin screens.
- Added project setup and demo workflow in `README.md`.
- Added `vercel.json` for the client and `render.yaml` for the server. Server CORS is restricted to the configured client origin and local development origins.

### Pending

- Connect the project to Vercel and Render accounts, set their environment variables, and publish the services. No cloud deployment has been run from this workspace.
- Supply a MongoDB Atlas URI and Gemini API key in the Codespaces environment to use database-backed pages and AI chat.
- Pending Phase 3 Bitext task: only after the user is in Codespaces and confirms the chatbot works, import exactly five CSV examples per intent into the `intents` collection for intent identification and chatbot testing. Until that confirmation, do not inspect or import the CSV. Never use Bitext replies as facts; use company FAQs, products, and purchases as the only answer sources, and credit Bitext and its license in `README.md` when implementing the import.
- Connect this folder to a GitHub repository before committing or pushing; no Git repository is linked in the current workspace.

## How to run in GitHub Codespaces

1. Reopen the repository in its dev container; `npm install` runs after the container is created.
2. Copy `.env.example` to `.env` in the repository root. Set `MONGODB_URI` to a MongoDB Atlas database for this demo, set a long random `JWT_SECRET`, and set the three demo passwords (`DEMO_ADMIN_PASSWORD`, `DEMO_AGENT_PASSWORD`, `DEMO_CUSTOMER_PASSWORD`) to private values of at least 12 characters. Set `GEMINI_API_KEY` for chat and mystery checks.
3. Run `npm run seed` to insert or update the fictional demo records. It does not clear unrelated documents.
4. In separate terminals, run `npm run dev --workspace server` and `npm run dev --workspace client`.
5. Open forwarded port 5173. The API status endpoint is `/api/health` on port 4000.

## Manual checks

- Sign in as `admin@kindred.demo` with `DEMO_ADMIN_PASSWORD`, `agent@kindred.demo` with `DEMO_AGENT_PASSWORD`, or one of the three customers with `DEMO_CUSTOMER_PASSWORD` from the ignored `.env` file.
- Customer: browse products and policy downloads, check purchase ownership, send a FAQ chat, ask for a human or an unknown answer, try a callback request, and change contact preferences.
- Agent: open an escalated ticket, assign it, change its status, and complete callback or follow-up tasks.
- Admin: edit catalog data and FAQs; run follow-ups twice with the same date and check that no duplicates appear; run solicitation and verify only opted-in customers appear in the outbox; score a mystery reply.
- Gemini-dependent checks require a working API key and selected model. Policy downloads and catalog pages require MongoDB; both can still be exercised without a Gemini key.
