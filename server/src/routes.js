import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import mongoose from 'mongoose';
import { allowRoles, requireAuth } from './auth.js';
import { Chat, Company, ContactLog, FAQ, Product, Purchase, Ticket, User } from './models.js';

const router = Router();
const genai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
const modelName = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const customerOnly = [requireAuth, allowRoles('customer')];
const staffOnly = [requireAuth, allowRoles('agent', 'admin')];
const adminOnly = [requireAuth, allowRoles('admin')];

function validId(value) {
  return mongoose.isValidObjectId(value);
}

function dayStart(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function idOf(value) {
  return value?._id?.toString?.() || value?.toString?.();
}

async function upsertContactLog(dedupeKey, values) {
  const result = await ContactLog.updateOne({ dedupeKey }, { $setOnInsert: { ...values, dedupeKey } }, { upsert: true });
  return result.upsertedCount === 1;
}

async function generateReply({ message, company, product, faqs, history = [], summaryOnly = false }) {
  if (!genai) throw new Error('The Gemini API key is not configured.');

  const needsHuman = /\b(human|person|agent|refund|complaint|complain|chargeback|charged twice|wrong charge|card declined|payment failed|billing problem|payment problem)\b/i.test(message);

  const prompt = `You are the customer support assistant for ${company.name}. Use only the company facts included below. Never invent a price, policy, discount, or promise. If the facts do not answer the question, ask for a human and escalate. Escalate immediately for refund requests, complaints, payment problems, or a request to speak with a person. This request is ${summaryOnly ? 'a private internal quality check; do not create a real support ticket or claim a person will contact anyone' : 'from a customer'}.\n\nCompany policy and description:\n${company.description}\n${company.policy}\n\nSelected product:\n${product ? JSON.stringify({ name: product.name, type: product.type, price: product.price, currency: product.currency, description: product.description, policy: product.policy }) : 'No product selected.'}\n\nRelevant FAQs:\n${faqs.map((faq) => `Q: ${faq.question}\nA: ${faq.answer}`).join('\n\n')}\n\nRecent conversation:\n${history.map((item) => `${item.role}: ${item.text}`).join('\n')}\n\nCustomer message:\n${message}\n\nReturn only a JSON object with these string/boolean fields: {"reply":"short professional answer","escalate":false,"summary":"one sentence summary for the agent"}. Set escalate=true when required above or when the answer is missing. If escalating, ${summaryOnly ? 'briefly say this answer requires a human review for the purpose of the test, without promising follow-up' : 'say politely that a human will follow up'}; do not decide refunds or payment outcomes.`;

  const result = await genai.interactions.create({ model: modelName, input: prompt, store: false });
  const output = result.output_text || '';
  const objectText = output.match(/\{[\s\S]*\}/)?.[0];
  if (!objectText) throw new Error('Gemini returned an unreadable response.');
  const parsed = JSON.parse(objectText);
  if (typeof parsed.reply !== 'string' || typeof parsed.escalate !== 'boolean') {
    throw new Error('Gemini returned an incomplete response.');
  }
  if ((needsHuman || parsed.escalate) && !summaryOnly) {
    return {
      reply: needsHuman
        ? 'This request needs a human support specialist. I have opened a ticket so your issue can be reviewed.'
        : 'I could not find that answer in this company’s information. I have opened a ticket for a human support specialist to review.',
      escalate: true,
      summary: String(parsed.summary || message).slice(0, 500),
    };
  }
  return { reply: parsed.reply.slice(0, 1500), escalate: parsed.escalate, summary: String(parsed.summary || message).slice(0, 500) };
}

async function createTicket({ customerId, companyId, chatId = null, subject, summary }) {
  return Ticket.create({ customer: customerId, company: companyId, chat: chatId, subject, summary });
}

router.get('/companies', async (_req, res) => {
  const companies = await Company.find().select('name slug description policy').sort('name');
  res.json({ companies });
});

router.get('/companies/:slug/policy', async (req, res) => {
  const company = await Company.findOne({ slug: req.params.slug }).select('name policy');
  if (!company) return res.status(404).json({ message: 'Company not found.' });
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${company.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-policy.txt"`);
  res.send(`${company.name} policy\n\n${company.policy}\n`);
});

router.get('/products', async (req, res) => {
  const filter = req.query.company && validId(req.query.company) ? { company: req.query.company } : {};
  const products = await Product.find(filter).select('company name type price currency description policy').populate('company', 'name slug').sort('name');
  res.json({ products });
});

router.get('/products/:id/policy', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid product.' });
  const product = await Product.findById(req.params.id).select('name policy company').populate('company', 'name');
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-policy.txt"`);
  res.send(`${product.company.name} — ${product.name} policy\n\n${product.policy}\n`);
});

router.get('/me/purchases', ...customerOnly, async (req, res) => {
  const purchases = await Purchase.find({ customer: req.user.sub }).populate({ path: 'product', select: 'company name type price currency description policy', populate: { path: 'company', select: 'name slug' } }).sort({ purchasedAt: -1 });
  res.json({ purchases });
});

router.patch('/me/contact-preferences', requireAuth, allowRoles('customer'), async (req, res) => {
  const updates = {};
  if (typeof req.body.contactOptOut === 'boolean') {
    updates.contactOptOut = req.body.contactOptOut;
    if (req.body.contactOptOut) updates.solicitationConsent = false;
  }
  if (typeof req.body.solicitationConsent === 'boolean') {
    const current = await User.findById(req.user.sub).select('contactOptOut');
    updates.solicitationConsent = req.body.solicitationConsent && !current.contactOptOut;
  }
  if (!Object.keys(updates).length) return res.status(400).json({ message: 'Choose a contact preference to update.' });
  const user = await User.findByIdAndUpdate(req.user.sub, updates, { new: true }).select('contactOptOut solicitationConsent');
  res.json({ preferences: user });
});

router.get('/me/contact-preferences', requireAuth, allowRoles('customer'), async (req, res) => {
  const user = await User.findById(req.user.sub).select('contactOptOut solicitationConsent');
  res.json({ preferences: user });
});

router.post('/chat', ...customerOnly, async (req, res) => {
  const { companyId, productId, message, chatId } = req.body;
  if (!validId(companyId) || typeof message !== 'string' || !message.trim() || message.length > 2000) {
    return res.status(400).json({ message: 'Choose a company and enter a message under 2,000 characters.' });
  }
  const company = await Company.findById(companyId);
  if (!company) return res.status(404).json({ message: 'Company not found.' });
  let product = null;
  if (productId) {
    if (!validId(productId)) return res.status(400).json({ message: 'Invalid product.' });
    product = await Product.findOne({ _id: productId, company: companyId });
    if (!product) return res.status(400).json({ message: 'Choose a product from this company.' });
  }
  const faqs = await FAQ.find({ company: companyId, $or: [{ product: null }, ...(product ? [{ product: product.id }] : [])] }).limit(25);
  let chat;
  if (chatId) {
    chat = await Chat.findOne({ _id: chatId, customer: req.user.sub, status: 'open', company: companyId, product: productId || null });
    if (!chat) return res.status(404).json({ message: 'This conversation is not available.' });
  } else {
    chat = await Chat.create({ customer: req.user.sub, company: companyId, product: productId || null, messages: [] });
  }
  const history = chat.messages.slice(-8).map(({ role, text }) => ({ role, text }));
  chat.messages.push({ role: 'customer', text: message.trim() });

  try {
    const answer = await generateReply({ message: message.trim(), company, product, faqs, history });
    chat.messages.push({ role: 'assistant', text: answer.reply });
    await chat.save();
    let ticket = null;
    if (answer.escalate) {
      ticket = await createTicket({ customerId: req.user.sub, companyId, chatId: chat.id, subject: `Support request: ${message.trim().slice(0, 80)}`, summary: answer.summary });
    }
    return res.json({ chatId: chat.id, reply: answer.reply, escalated: Boolean(ticket), ticket: ticket ? { id: ticket.id, status: ticket.status } : null });
  } catch (error) {
    await chat.save();
    console.error('Gemini request failed:', error.message);
    return res.status(503).json({ chatId: chat.id, message: 'I’m sorry, I can’t reach our support assistant right now. You can create a support ticket and a person will follow up.', offerTicket: true });
  }
});

router.post('/tickets', ...customerOnly, async (req, res) => {
  const { chatId, subject, message } = req.body;
  if (typeof subject !== 'string' || !subject.trim() || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ message: 'A subject and message are required.' });
  }
  let companyId = req.user.company;
  if (chatId) {
    const chat = await Chat.findOne({ _id: chatId, customer: req.user.sub });
    if (!chat) return res.status(404).json({ message: 'Conversation not found.' });
    companyId = chat.company;
  }
  if (!companyId) return res.status(400).json({ message: 'Choose a company before creating a ticket.' });
  const ticket = await createTicket({ customerId: req.user.sub, companyId, chatId: chatId || null, subject: subject.trim().slice(0, 120), summary: message.trim().slice(0, 1000) });
  res.status(201).json({ ticket: { id: ticket.id, status: ticket.status } });
});

router.get('/tickets', ...staffOnly, async (_req, res) => {
  const tickets = await Ticket.find().populate('customer', 'name email').populate('company', 'name').populate('assignedAgent', 'name').populate('chat').sort({ createdAt: -1 });
  res.json({ tickets });
});

router.patch('/tickets/:id', ...staffOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid ticket.' });
  const updates = {};
  if (['open', 'in-progress', 'resolved'].includes(req.body.status)) updates.status = req.body.status;
  if (req.body.assignToMe === true) updates.assignedAgent = req.user.sub;
  if (!Object.keys(updates).length) return res.status(400).json({ message: 'No valid ticket changes were provided.' });
  const ticket = await Ticket.findByIdAndUpdate(req.params.id, updates, { new: true }).populate('customer', 'name email').populate('company', 'name').populate('assignedAgent', 'name').populate('chat');
  if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
  res.json({ ticket });
});

router.get('/agent/call-list', ...staffOnly, async (_req, res) => {
  const calls = await ContactLog.find({ status: 'task', kind: { $in: ['renewal-call', 'feedback-call', 'callback-call'] } }).populate('customer', 'name email contactOptOut').populate({ path: 'purchase', populate: { path: 'product', select: 'name type' } }).sort({ scheduledAt: 1 });
  res.json({ calls: calls.filter((call) => call.customer && (call.kind === 'callback-call' || !call.customer.contactOptOut)) });
});

router.patch('/agent/call-list/:id/complete', ...staffOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid call task.' });
  const log = await ContactLog.findOneAndUpdate({ _id: req.params.id, status: 'task', kind: { $in: ['renewal-call', 'feedback-call', 'callback-call'] } }, { status: 'complete' }, { new: true });
  if (!log) return res.status(404).json({ message: 'Call task not found or already complete.' });
  res.json({ log });
});

router.get('/admin/outbox', ...adminOnly, async (_req, res) => {
  const emails = await ContactLog.find({ status: 'outbox', kind: { $in: ['renewal-email', 'feedback-email', 'solicitation'] } }).populate({ path: 'customer', match: { contactOptOut: false }, select: 'name email' }).populate('company', 'name').populate({ path: 'purchase', populate: { path: 'product', select: 'name' } }).sort({ createdAt: -1 });
  res.json({ emails: emails.filter((email) => email.customer) });
});

router.post('/callback-requests', ...customerOnly, async (req, res) => {
  const { companyId, message = '' } = req.body;
  if (!validId(companyId) || typeof message !== 'string' || message.length > 1000) return res.status(400).json({ message: 'Choose a company and enter an optional message under 1,000 characters.' });
  const company = await Company.findById(companyId).select('name');
  if (!company) return res.status(404).json({ message: 'Company not found.' });
  const log = await ContactLog.create({ customer: req.user.sub, company: companyId, kind: 'callback-call', status: 'task', scheduledAt: new Date(), note: `Customer requested a callback from ${company.name}.${message.trim() ? ` Message: ${message.trim()}` : ''} This is an agent task; no call is placed automatically.` });
  res.status(201).json({ request: { id: log.id, status: log.status }, message: 'Your callback request was added to the agent call list. No call is placed automatically.' });
});

router.get('/admin/reports', ...adminOnly, async (_req, res) => {
  const [customers, agents, products, purchases, openTickets, calls, emails, mysteryChecks] = await Promise.all([
    User.countDocuments({ role: 'customer' }), User.countDocuments({ role: 'agent' }), Product.countDocuments(), Purchase.countDocuments(),
    Ticket.countDocuments({ status: { $ne: 'resolved' } }), ContactLog.countDocuments({ status: 'task', kind: { $in: ['renewal-call', 'feedback-call', 'callback-call'] } }),
    ContactLog.countDocuments({ status: 'outbox' }), ContactLog.countDocuments({ kind: 'mystery' }),
  ]);
  res.json({ reports: { customers, agents, products, purchases, openTickets, pendingCalls: calls, outboxEmails: emails, mysteryChecks } });
});

router.post('/admin/follow-ups/run', ...adminOnly, async (req, res) => {
  const runDate = dayStart(req.body.date);
  if (!runDate) return res.status(400).json({ message: 'Choose a valid date.' });
  const nextDay = new Date(runDate.getTime() + 24 * 60 * 60 * 1000);
  const endNextDay = new Date(nextDay.getTime() + 24 * 60 * 60 * 1000);
  const activeSubscriptions = await Purchase.find({ status: 'active', expiresAt: { $gte: nextDay, $lt: endNextDay } }).populate({ path: 'product', match: { type: 'subscription' } });
  const pastOneTimePurchases = await Purchase.find({ purchasedAt: { $lt: endNextDay } }).populate({ path: 'product', match: { type: 'one-time' } });
  let created = 0;

  for (const purchase of activeSubscriptions) {
    if (!purchase.product) continue;
    const customer = await User.findOne({ _id: purchase.customer, contactOptOut: false });
    if (!customer) continue;
    const discount = purchase.product.renewalDiscountPercent;
    const when = new Date(runDate);
    const note = `Your ${purchase.product.name} subscription renews tomorrow. Renewing before expiry includes the ${discount}% renewal discount. This is optional; contact support if you need help.`;
    for (const [kind, status, suffix] of [['renewal-call', 'task', 'call'], ['renewal-email', 'outbox', 'email']]) {
      if (await upsertContactLog(`${purchase.id}:${kind}`, { customer: customer.id, company: purchase.product.company, purchase: purchase.id, kind, status, scheduledAt: when, note: `${note} (Renewal ${suffix} follow-up.)` })) created += 1;
    }
  }

  for (const purchase of pastOneTimePurchases) {
    if (!purchase.product) continue;
    const customer = await User.findOne({ _id: purchase.customer, contactOptOut: false });
    if (!customer) continue;
    const note = `We hope you are enjoying ${purchase.product.name}. If you would like, please share feedback. There is no need to respond.`;
    for (const [kind, status, suffix] of [['feedback-call', 'task', 'call'], ['feedback-email', 'outbox', 'email']]) {
      if (await upsertContactLog(`${purchase.id}:${kind}`, { customer: customer.id, company: purchase.product.company, purchase: purchase.id, kind, status, scheduledAt: runDate, note: `${note} (Feedback ${suffix} follow-up.)` })) created += 1;
    }
  }
  res.json({ created, date: req.body.date, message: `Created ${created} follow-up records. Existing records were left unchanged.` });
});

router.post('/admin/solicitations/run', ...adminOnly, async (req, res) => {
  const runDate = dayStart(req.body.date);
  if (!runDate) return res.status(400).json({ message: 'Choose a valid date.' });
  const customers = await User.find({ role: 'customer', solicitationConsent: true, contactOptOut: false });
  let created = 0;
  for (const customer of customers) {
    const purchases = await Purchase.find({ customer: customer.id }).populate('product');
    const ownedIds = new Set(purchases.map((purchase) => idOf(purchase.product)));
    const companyIds = [...new Set(purchases.map((purchase) => idOf(purchase.product?.company)).filter(Boolean))];
    for (const companyId of companyIds) {
      const sourcePurchase = purchases.find((purchase) => idOf(purchase.product?.company) === companyId);
      const offer = await Product.findOne({ company: companyId, _id: { $nin: [...ownedIds] } }).sort('price');
      if (!sourcePurchase || !offer) continue;
      const note = `You may be interested in ${offer.name} from ${offer.price} ${offer.currency}. This optional offer is shared because you agreed to receive relevant offers. No response is needed.`;
      if (await upsertContactLog(`solicitation:${customer.id}:${companyId}`, { customer: customer.id, company: companyId, purchase: sourcePurchase.id, kind: 'solicitation', status: 'outbox', scheduledAt: runDate, note })) created += 1;
    }
  }
  res.json({ created, message: `Saved ${created} opted-in offers to the email outbox.` });
});

router.post('/admin/mystery-checks', ...adminOnly, async (req, res) => {
  const { companyId, productId, message, score } = req.body;
  if (!validId(companyId) || !validId(productId) || typeof message !== 'string' || !message.trim() || !Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ message: 'Choose a company and product, enter a customer message, and score the reply from 1 to 5.' });
  }
  const company = await Company.findById(companyId);
  const product = await Product.findOne({ _id: productId, company: companyId });
  if (!company || !product) return res.status(404).json({ message: 'Company or product not found.' });
  const faqs = await FAQ.find({ company: companyId, $or: [{ product: null }, { product: productId }] }).limit(25);
  try {
    const response = await generateReply({ message: message.trim(), company, product, faqs, summaryOnly: true });
    const log = await ContactLog.create({ customer: req.user.sub, company: companyId, kind: 'mystery', status: 'complete', scheduledAt: new Date(), score, note: `Test question: ${message.trim().slice(0, 800)}\nBot reply: ${response.reply}` });
    res.status(201).json({ check: log, reply: response.reply, escalated: response.escalate });
  } catch (error) {
    console.error('Mystery check failed:', error.message);
    res.status(503).json({ message: 'Gemini is unavailable. The mystery check was not saved.' });
  }
});

router.get('/admin/mystery-checks', ...adminOnly, async (_req, res) => {
  const checks = await ContactLog.find({ kind: 'mystery' }).populate('company', 'name').populate('customer', 'name').sort({ createdAt: -1 });
  res.json({ checks });
});

router.get('/admin/companies', ...adminOnly, async (_req, res) => res.json({ companies: await Company.find().sort('name') }));
router.post('/admin/companies', ...adminOnly, async (req, res) => {
  const { name, slug, description, policy } = req.body;
  if (![name, slug, description, policy].every((value) => typeof value === 'string' && value.trim())) return res.status(400).json({ message: 'Name, slug, description, and policy are required.' });
  const company = await Company.create({ name: name.trim(), slug: slug.trim().toLowerCase(), description: description.trim(), policy: policy.trim() });
  res.status(201).json({ company });
});
router.patch('/admin/companies/:id', ...adminOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid company.' });
  const allowed = ['name', 'slug', 'description', 'policy'];
  const updates = Object.fromEntries(allowed.filter((key) => typeof req.body[key] === 'string').map((key) => [key, req.body[key].trim()]));
  const company = await Company.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!company) return res.status(404).json({ message: 'Company not found.' });
  res.json({ company });
});
router.delete('/admin/companies/:id', ...adminOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid company.' });
  const inUse = await Promise.all([Product.exists({ company: req.params.id }), User.exists({ company: req.params.id }), Ticket.exists({ company: req.params.id }), ContactLog.exists({ company: req.params.id }), FAQ.exists({ company: req.params.id }), Chat.exists({ company: req.params.id })]);
  if (inUse.some(Boolean)) return res.status(409).json({ message: 'This company is referenced by products or support records and cannot be deleted.' });
  const company = await Company.findByIdAndDelete(req.params.id);
  if (!company) return res.status(404).json({ message: 'Company not found.' });
  res.json({ deleted: true });
});

router.get('/admin/products', ...adminOnly, async (_req, res) => res.json({ products: await Product.find().populate('company', 'name').sort('name') }));
router.post('/admin/products', ...adminOnly, async (req, res) => {
  const { company, name, type, price, description, policy, renewalDiscountPercent } = req.body;
  if (!validId(company) || !await Company.exists({ _id: company }) || !name?.trim?.() || !['one-time', 'subscription'].includes(type) || !Number.isFinite(Number(price)) || Number(price) < 0 || !description?.trim?.() || !policy?.trim?.()) return res.status(400).json({ message: 'Provide valid product details.' });
  const product = await Product.create({ company, name: name.trim(), type, price: Number(price), description: description.trim(), policy: policy.trim(), renewalDiscountPercent: type === 'subscription' ? Math.max(1, Math.min(100, Number(renewalDiscountPercent) || 10)) : 0 });
  res.status(201).json({ product });
});
router.patch('/admin/products/:id', ...adminOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid product.' });
  const allowed = ['name', 'type', 'price', 'description', 'policy', 'renewalDiscountPercent'];
  const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, key === 'price' || key === 'renewalDiscountPercent' ? Number(req.body[key]) : req.body[key]]));
  if (updates.type === 'subscription' && (!updates.renewalDiscountPercent || updates.renewalDiscountPercent < 1)) updates.renewalDiscountPercent = 10;
  if (updates.type === 'one-time') updates.renewalDiscountPercent = 0;
  const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ product });
});
router.delete('/admin/products/:id', ...adminOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid product.' });
  const inUse = await Promise.all([Purchase.exists({ product: req.params.id }), FAQ.exists({ product: req.params.id }), Chat.exists({ product: req.params.id })]);
  if (inUse.some(Boolean)) return res.status(409).json({ message: 'This product has purchases or FAQs and cannot be deleted.' });
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ deleted: true });
});

router.get('/admin/faqs', ...adminOnly, async (_req, res) => res.json({ faqs: await FAQ.find().populate('company', 'name').populate('product', 'name').sort('question') }));
router.post('/admin/faqs', ...adminOnly, async (req, res) => {
  const { company, product, question, answer } = req.body;
  if (!validId(company) || !await Company.exists({ _id: company }) || !question?.trim?.() || !answer?.trim?.()) return res.status(400).json({ message: 'Company, question, and answer are required.' });
  if (product && (!validId(product) || !await Product.exists({ _id: product, company }))) return res.status(400).json({ message: 'Choose a product from the selected company.' });
  const faq = await FAQ.create({ company, product: product || null, question: question.trim(), answer: answer.trim() });
  res.status(201).json({ faq });
});
router.patch('/admin/faqs/:id', ...adminOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid FAQ.' });
  const allowed = ['question', 'answer', 'product'];
  const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key]]));
  const existing = await FAQ.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: 'FAQ not found.' });
  if (updates.product === '') updates.product = null;
  if (updates.product && (!validId(updates.product) || !await Product.exists({ _id: updates.product, company: existing.company }))) return res.status(400).json({ message: 'Choose a product from the FAQ company.' });
  Object.assign(existing, updates);
  const faq = await existing.save();
  res.json({ faq });
});
router.delete('/admin/faqs/:id', ...adminOnly, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid FAQ.' });
  const faq = await FAQ.findByIdAndDelete(req.params.id);
  if (!faq) return res.status(404).json({ message: 'FAQ not found.' });
  res.json({ deleted: true });
});

export default router;

