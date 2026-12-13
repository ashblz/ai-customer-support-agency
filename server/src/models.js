import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'agent', 'admin'], required: true },
  company: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
  contactOptOut: { type: Boolean, default: false },
  solicitationConsent: { type: Boolean, default: false },
}, { timestamps: true });

const companySchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  policy: { type: String, required: true },
}, { timestamps: true });

const productSchema = new Schema({
  company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['one-time', 'subscription'], required: true },
  price: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'USD' },
  description: { type: String, required: true },
  policy: { type: String, required: true },
  renewalDiscountPercent: { type: Number, default: 0, min: 0, max: 100 },
}, { timestamps: true });
productSchema.index({ company: 1, name: 1 }, { unique: true });

const purchaseSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  purchasedAt: { type: Date, required: true },
  expiresAt: { type: Date, default: null },
  status: { type: String, enum: ['active', 'expired', 'complete'], required: true },
}, { timestamps: true });

const faqSchema = new Schema({
  company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
  question: { type: String, required: true },
  answer: { type: String, required: true },
}, { timestamps: true });
faqSchema.index({ company: 1, question: 1 }, { unique: true });

const chatSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
  messages: [{ role: { type: String, enum: ['customer', 'assistant', 'agent'], required: true }, text: { type: String, required: true }, sentAt: { type: Date, default: Date.now } }],
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
}, { timestamps: true });

const ticketSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  chat: { type: Schema.Types.ObjectId, ref: 'Chat', default: null },
  assignedAgent: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  subject: { type: String, required: true },
  summary: { type: String, default: '' },
  status: { type: String, enum: ['open', 'in-progress', 'resolved'], default: 'open' },
}, { timestamps: true });

const contactLogSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  company: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
  purchase: { type: Schema.Types.ObjectId, ref: 'Purchase', default: null },
  dedupeKey: { type: String, unique: true, sparse: true },
  kind: { type: String, enum: ['renewal-call', 'renewal-email', 'feedback-call', 'feedback-email', 'callback-call', 'solicitation', 'mystery'], required: true },
  status: { type: String, enum: ['task', 'outbox', 'complete'], required: true },
  scheduledAt: { type: Date, default: null },
  note: { type: String, default: '' },
  score: { type: Number, min: 1, max: 5, default: null },
}, { timestamps: true });

export const User = model('User', userSchema);
export const Company = model('Company', companySchema);
export const Product = model('Product', productSchema);
export const Purchase = model('Purchase', purchaseSchema);
export const FAQ = model('FAQ', faqSchema);
export const Chat = model('Chat', chatSchema);
export const Ticket = model('Ticket', ticketSchema);
export const ContactLog = model('ContactLog', contactLogSchema);
