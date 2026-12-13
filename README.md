# Kindred Support

Kindred is a demo customer support agency for hackathon problem statement PS04. It gives two fictional client companies a product catalog, company policies, grounded customer support chat, human ticket and call task queues, follow-up records, an email outbox, opt-in offers, and internal mystery checks.

## Stack

- `client/`: React, Vite, and Tailwind CSS.
- `server/`: Node.js, Express, JWT, and the Google GenAI JavaScript SDK.
- Database: MongoDB Atlas through Mongoose models.
- Gemini runs only on the server. `GEMINI_MODEL` selects the model; the default in `.env.example` is `gemini-3.8-flash`.

The chatbot sends the selected company and product information plus that company's relevant FAQs in each request. It does not train a model or use information from other companies. It opens a ticket for missing answers, human requests, complaints, refunds, and payment problems. Gemini API failures return a polite error with a ticket option.

## Run in GitHub Codespaces

1. Open the repository in its dev container. It uses Node 24 LTS and runs `npm install` after creation.
2. Copy `.env.example` to `.env` in the repository root. Set `MONGODB_URI` to a MongoDB Atlas database dedicated to this demo and `JWT_SECRET` to a long random value. Set three private demo passwords (`DEMO_ADMIN_PASSWORD`, `DEMO_AGENT_PASSWORD`, and `DEMO_CUSTOMER_PASSWORD`), each at least 12 characters. Add a Gemini API key to `GEMINI_API_KEY` to use the chatbot and mystery checks. Keep `.env` local; it is Git-ignored.
3. Run `npm run seed` once to insert or update the fictional demo companies, products, users, purchases, and FAQs. The seed uses upserts and leaves unrelated records and collections alone.
4. In one terminal, run `npm run dev --workspace server`.
5. In another terminal, run `npm run dev --workspace client`, then open forwarded port 5173.

The API health check is at `http://localhost:4000/api/health`.

### Demo accounts

| Role | Email | Password setting in local `.env` |
| --- | --- | --- |
| Admin | `admin@kindred.demo` | `DEMO_ADMIN_PASSWORD` |
| Agent | `agent@kindred.demo` | `DEMO_AGENT_PASSWORD` |
| Customer | `alex@example.demo` | `DEMO_CUSTOMER_PASSWORD` |
| Customer | `jamie@example.demo` | `DEMO_CUSTOMER_PASSWORD` |
| Customer | `riley@example.demo` | `DEMO_CUSTOMER_PASSWORD` |

These credentials and all sample company, product, purchase, FAQ, customer, chat, and support data are fictional and for local demos only. Do not use them for a real service.

## Demo workflow

1. Sign in as a customer. Browse both companies, open product and company policy downloads, and view only that account's purchases.
2. Start a support chat. Select the company and product before sending a question. Ask an in-scope FAQ, then try an unknown question, refund, complaint, payment problem, or human request to see ticket escalation. The callback button creates a task in the agent call list; it does not place a call.
3. Sign in as an agent to review and update tickets, assign one to yourself, and complete call tasks.
4. Sign in as admin to edit companies, products, and FAQs; run follow-ups for a selectable date; inspect saved emails in the outbox; create relevant offers for opted-in customers; and run a scored mystery check.
5. Run follow-ups again with the same date. Existing records are deduplicated in `contactLogs`. No email is sent.

The seeded subscription products have a 10% renewal discount recorded in product data. A renewal message is created only for an active subscription expiring the day after the selected run date. Expired subscriptions never receive renewal offers. One-time purchase feedback and renewal records are each limited to one call task and one outbox entry per purchase. Opted-out customers are skipped, and their pending outbound items are hidden from staff views.

## Deployment configuration

Deployment manifests are included for the Phase 7 targets:

- Vercel: import the repository with the repository root as the project root. `vercel.json` builds the client workspace. Set `VITE_API_URL` to the Render server origin, without a trailing slash.
- Render: create a Blueprint from `render.yaml`. Set `MONGODB_URI`, `GEMINI_API_KEY`, and `CLIENT_URL` in the service environment. `CLIENT_URL` must exactly match the deployed Vercel origin, including `https://` and without a trailing slash. Render generates `JWT_SECRET`.

Deployments also need a MongoDB Atlas database and a Gemini API key. The client and server deployment manifests are ready, but publishing them requires connecting the project to the user's Vercel and Render accounts.

## Project phases

See [`PROGRESS.md`](PROGRESS.md) for completed work, remaining deployment setup, and manual checks. The governing project brief is [`AGENTS.md`](AGENTS.md).

