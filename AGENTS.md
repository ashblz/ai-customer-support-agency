# Project: AI Customer Support Agency (Hackathon PS04)

## Goal
A third-party support agency that client companies hire to handle their customer support.
The website shows client products and policies, has an AI chatbot, and has dashboards for
human agents. The bot answers queries, gives instant solutions and escalates complex issues.

## How you must work
- Build ONE phase at a time. Stop after each phase, say how to test it, and wait for "next".
- Do not add features, libraries or services that are not listed here. Ask first.
- Keep code simple and readable. Do not rewrite working files without a reason.
- We develop in GitHub Codespaces from VS Code. Do not ask me to install anything on my PC.
  Add a .devcontainer config for Node LTS.
- Install software and packages only inside the active Codespace when the project needs them. Before installing, tell the user what will be installed and why. Record required packages in `package.json` or required development tools in `.devcontainer` so they are available after rebuild. Do not add tools or services outside the agreed stack without asking first.
- Secrets go in .env (git-ignored). Provide .env.example.
- After each phase, update PROGRESS.md (done, pending, how to run).

## Stack
- client/: React (Vite) + Tailwind
- server/: Node.js + Express, JWT auth
- Database: MongoDB Atlas (cloud)
- AI: Google Gemini API, called only from the server. Model name from GEMINI_MODEL.
  Check current official docs for the SDK and model names.

## Roles
- Customer: views products, purchases and policies; chats; opts out of contact.
- Agent: handles escalated tickets and the call list.
- Admin: manages companies, products and FAQs; sees reports.

## Data (seed with made-up data only)
2 client companies, 6 products (one-time and subscription), 25 FAQs,
3 customers with purchases.
Collections: users, companies, products, purchases, faqs, chats, tickets, contactLogs.

## Service types
1. Inbound: customer contacts us (chat or callback request).
2. Outbound: feedback or renewal follow-up.
3. Solicitation: relevant offers, only to customers who agreed to receive them.
4. Mystery: internal quality check where an admin poses as a customer and scores replies.
Calls are NOT real phone calls. They are tasks in the agent's call list.
Emails are NOT really sent. They are saved to an outbox shown in the admin panel.

## Chatbot rules
- Greet, listen, identify the company and product, then answer.
- Answer only from that company's data. Never invent prices, policies or discounts.
  No training is needed: pass the relevant FAQs and product data in the prompt.
- Escalate (create a ticket with an AI summary) when: the answer is not in the data,
  the customer asks for a human, or it is a refund, complaint or payment problem.
- Show a customer only their own purchases.
- On API errors or rate limits, show a polite message and offer a ticket.

## Follow-up rules (strict)
- Subscription or policy: ONE call task and ONE email, one day before expiry,
  with a renewal discount. No discount after expiry.
- One-time purchase: ONE feedback call task and ONE feedback email.
- Never repeat. Record each in contactLogs and check it before creating another.
- Respect opt-out. Wording is professional and never pressuring.
- Admin has a "Run follow-ups" button with a selectable date, for the demo.

## Phases
1. Project setup, database models, seed data, login with roles.
2. Website: company and product pages, "My purchases", policy download.
3. Chatbot with Gemini.
4. Escalation, tickets and agent dashboard.
5. Follow-ups, call list and email outbox.
6. Solicitation and mystery checks.
7. Mobile UI polish, README, deployment (Vercel for client, Render for server).
Later, only if asked: Hindi/Hinglish, photo complaints, vector search, payments.

## Deferred Phase 3 note: Bitext intent examples
- The Bitext CSV is in `data/`. Do not inspect or import it before Phase 3.
- During Phase 3, add an import script that loads exactly 5 examples per intent into the MongoDB `intents` collection.
- Use these examples only for intent identification and chatbot testing. Never use Bitext replies as factual answers; answer only from the relevant company's FAQs, products, and purchases.
- Credit Bitext and include the dataset license in `README.md` when implementing the Phase 3 import.
