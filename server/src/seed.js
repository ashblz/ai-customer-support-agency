import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { User, Company, Product, Purchase, FAQ } from './models.js';
import { hashPassword } from './password.js';

const faqData = [
  ['How long does setup take?', 'Most Cedar Desk workspaces are ready within one business day.'],
  ['Can I invite my team?', 'Yes. Team members can be invited from the workspace settings.'],
  ['Is there a free trial?', 'The Cedar Desk Starter plan includes a 14-day trial.'],
  ['How do I change my plan?', 'An account owner can change a plan from workspace billing settings.'],
  ['Can I cancel my subscription?', 'You can turn off renewal in billing settings before the next renewal date.'],
  ['What happens when I cancel?', 'Your paid access stays available until the current billing period ends.'],
  ['Do you offer refunds?', 'Cedar Desk purchases are handled under the refund terms shown at purchase. Please contact support for a review.'],
  ['Which payment methods are supported?', 'Major credit and debit cards are supported for online checkout.'],
  ['Can I export my data?', 'Workspace owners can request an export through support.'],
  ['How do I reset my password?', 'Use the password reset link on the sign-in page.'],
  ['Where can I get help?', 'Contact Cedar Desk support from the help section in your workspace.'],
  ['Does Cedar Desk work on mobile?', 'Cedar Desk is available in a mobile web browser.'],
  ['Can I change my billing email?', 'A workspace owner can update it from billing settings.'],
  ['Are annual plans available?', 'Annual billing is available on Cedar Desk Plus.'],
  ['Can I add seats later?', 'Yes. You can update the number of seats from your plan settings.'],
  ['How do I update my profile?', 'Open your profile menu and choose account settings.'],
  ['Is onboarding included?', 'A guided setup is included with Cedar Desk Plus.'],
  ['Can I pause my subscription?', 'Subscriptions cannot be paused; you can turn off renewal and restart later.'],
  ['Do you provide invoices?', 'Invoices are available in the billing section after a payment.'],
  ['What is the response time for support?', 'The support team usually responds within one business day.'],
  ['What does a journal include?', 'The Fieldnotes journal has 160 pages of recycled paper and a cloth cover.'],
  ['Is the journal refillable?', 'The Fieldnotes journal is a bound, non-refillable notebook.'],
  ['How long does delivery take?', 'Standard domestic delivery usually takes three to five business days.'],
  ['Can I return an unused journal?', 'Unused Fieldnotes journals can be returned within 30 days of delivery.'],
  ['What materials are used?', 'The Fieldnotes journal uses recycled paper and a cotton cloth cover.'],
];

async function seed() {
  const demoPasswords = {
    admin: process.env.DEMO_ADMIN_PASSWORD,
    agent: process.env.DEMO_AGENT_PASSWORD,
    customer: process.env.DEMO_CUSTOMER_PASSWORD,
  };
  if (Object.values(demoPasswords).some((password) => !password || password.length < 12)) {
    throw new Error('Set DEMO_ADMIN_PASSWORD, DEMO_AGENT_PASSWORD, and DEMO_CUSTOMER_PASSWORD in .env. Each must be at least 12 characters.');
  }
  await connectDatabase();
  const [cedar, fieldnotes] = await Promise.all([
    Company.findOneAndUpdate({ slug: 'cedar-desk' }, { $set: { name: 'Cedar Desk', description: 'Calm, capable tools for small teams.', policy: 'Purchases follow the terms shown at checkout. Subscription renewal can be turned off before the renewal date. Contact support for payment or refund questions.' } }, { upsert: true, new: true, setDefaultsOnInsert: true }),
    Company.findOneAndUpdate({ slug: 'fieldnotes-supply' }, { $set: { name: 'Fieldnotes Supply', description: 'Thoughtful stationery for everyday work.', policy: 'Unused items may be returned within 30 days of delivery. Standard domestic delivery takes three to five business days.' } }, { upsert: true, new: true, setDefaultsOnInsert: true }),
  ]);

  const productData = [
    { company: cedar.id, name: 'Cedar Desk Starter', type: 'subscription', price: 12, currency: 'USD', description: 'A shared workspace for a small team.', policy: 'Monthly subscription. Turn off renewal before the renewal date.', renewalDiscountPercent: 10 },
    { company: cedar.id, name: 'Cedar Desk Plus', type: 'subscription', price: 24, currency: 'USD', description: 'More room for growing teams.', policy: 'Monthly subscription. Turn off renewal before the renewal date.', renewalDiscountPercent: 10 },
    { company: cedar.id, name: 'Cedar Desk Team Kit', type: 'one-time', price: 49, currency: 'USD', description: 'A one-time workspace setup package.', policy: 'One-time purchase. Contact support for payment or refund questions.' },
    { company: fieldnotes.id, name: 'Fieldnotes Journal', type: 'one-time', price: 18, currency: 'USD', description: 'A cloth-bound, 160-page daily journal.', policy: 'Unused items may be returned within 30 days of delivery.' },
    { company: fieldnotes.id, name: 'Fieldnotes Planner', type: 'one-time', price: 22, currency: 'USD', description: 'A simple undated planner for everyday notes.', policy: 'Unused items may be returned within 30 days of delivery.' },
    { company: fieldnotes.id, name: 'Fieldnotes Pen Set', type: 'subscription', price: 8, currency: 'USD', description: 'A monthly delivery of smooth-writing pens.', policy: 'Monthly subscription. Turn off renewal before the renewal date.', renewalDiscountPercent: 10 },
  ];
  const products = await Promise.all(productData.map(({ company, name, ...data }) => Product.findOneAndUpdate({ company, name }, { $set: { ...data, company, name } }, { upsert: true, new: true, setDefaultsOnInsert: true })));
  const [starter, plus, team, journal, planner, penSet] = products;

  const demoPasswordHash = await hashPassword(demoPasswords.customer);
  const userData = [
    { name: 'Kindred Admin', email: 'admin@kindred.demo', passwordHash: await hashPassword(demoPasswords.admin), role: 'admin', contactOptOut: false },
    { name: 'Kindred Agent', email: 'agent@kindred.demo', passwordHash: await hashPassword(demoPasswords.agent), role: 'agent', contactOptOut: false },
    { name: 'Alex Morgan', email: 'alex@example.demo', passwordHash: demoPasswordHash, role: 'customer', company: cedar.id, contactOptOut: false, solicitationConsent: true },
    { name: 'Jamie Lee', email: 'jamie@example.demo', passwordHash: demoPasswordHash, role: 'customer', company: fieldnotes.id, contactOptOut: false, solicitationConsent: true },
    { name: 'Riley Shah', email: 'riley@example.demo', passwordHash: demoPasswordHash, role: 'customer', company: cedar.id, contactOptOut: true },
  ];
  const [admin, agent, customer1, customer2, customer3] = await Promise.all(userData.map(({ email, ...data }) => User.findOneAndUpdate({ email }, { $set: { ...data, email } }, { upsert: true, new: true, setDefaultsOnInsert: true })));

  const now = new Date();
  const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const purchaseData = [
    { customer: customer1.id, product: starter.id, purchasedAt: daysFromNow(-20), expiresAt: daysFromNow(10), status: 'active' },
    { customer: customer1.id, product: journal.id, purchasedAt: daysFromNow(-12), status: 'complete' },
    { customer: customer2.id, product: planner.id, purchasedAt: daysFromNow(-5), status: 'complete' },
    { customer: customer2.id, product: penSet.id, purchasedAt: daysFromNow(-15), expiresAt: daysFromNow(15), status: 'active' },
    { customer: customer3.id, product: team.id, purchasedAt: daysFromNow(-30), status: 'complete' },
    { customer: customer3.id, product: plus.id, purchasedAt: daysFromNow(-35), expiresAt: daysFromNow(-5), status: 'expired' },
  ];
  await Promise.all(purchaseData.map((purchase) => Purchase.findOneAndUpdate({ customer: purchase.customer, product: purchase.product }, { $set: purchase }, { upsert: true, new: true, setDefaultsOnInsert: true })));

  await Promise.all(faqData.map(([question, answer], index) => {
    const faq = { company: index < 20 ? cedar.id : fieldnotes.id, product: index < 20 ? null : journal.id, question, answer };
    return FAQ.findOneAndUpdate({ company: faq.company, question }, { $set: faq }, { upsert: true, new: true, setDefaultsOnInsert: true });
  }));

  console.log('Seed complete: 2 companies, 6 products, 25 FAQs, 3 customers, and 6 purchases.');
  console.log('Admin: admin@kindred.demo / use DEMO_ADMIN_PASSWORD from .env');
  console.log('Agent: agent@kindred.demo / use DEMO_AGENT_PASSWORD from .env');
  console.log('Customers: alex@example.demo, jamie@example.demo, riley@example.demo / use DEMO_CUSTOMER_PASSWORD from .env');
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
