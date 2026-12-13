import 'dotenv/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import { connectDatabase } from './db.js';
import { User } from './models.js';
import { allowRoles, requireAuth } from './auth.js';
import { verifyPassword } from './password.js';
import apiRoutes from './routes.js';

const app = express();
const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean));
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
});
app.use(express.json());
app.use('/api', apiRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });

    const user = await User.findOne({ email });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    const token = jwt.sign({ sub: user.id, role: user.role, company: user.company?.toString() || null }, process.env.JWT_SECRET, { expiresIn: '8h' });
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, company: user.company },
    });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub).select('name email role company contactOptOut');
    if (!user) return res.status(401).json({ message: 'Account not found.' });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/admin/health', requireAuth, allowRoles('admin'), (_req, res) => res.json({ status: 'ok', access: 'admin' }));
app.get('/api/agent/health', requireAuth, allowRoles('agent', 'admin'), (_req, res) => res.json({ status: 'ok', access: 'agent' }));

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

const port = Number(process.env.PORT) || 4000;
connectDatabase()
  .then(() => app.listen(port, '0.0.0.0', () => console.log(`API listening on port ${port}.`)))
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
