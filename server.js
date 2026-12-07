require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const multer = require('multer');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_FILE = path.resolve(ROOT, process.env.DATA_FILE || './data/store.json');
const UPLOAD_DIR = path.resolve(ROOT, process.env.UPLOAD_DIR || './uploads');
const SECRET = process.env.JWT_SECRET;
const COOKIE = 'ssj_admin';
if (!SECRET || SECRET.length < 32) { console.error('Set JWT_SECRET to a random value of at least 32 characters in .env'); process.exit(1); }
if (!process.env.ADMIN_PASSWORD_HASH || !process.env.ADMIN_DOB_HASH) { console.error('Admin not configured. Follow README setup instructions.'); process.exit(1); }
fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true }); fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const initial = {
  settings: { brand: 'Shri Seth Ji Cab Services', welcomeTitle: 'Your journey, our responsibility.', welcomeText: 'Comfortable rides. Transparent per-kilometre pricing. A team ready to help you travel across Central India.', heroImage: '', phone: '+91 00000 00000', whatsapp: '', contactName: 'Seth Ji Team', contactText: 'Tell us your pickup, destination and travel date. Our team will help you choose the right cab.', cityLine: 'Serving Indore and destinations across Central India' },
  cars: [
    { id: crypto.randomUUID(), model: 'Maruti Suzuki Dzire', category: 'Sedan', seats: 4, bags: 2, pricePerKm: 11, minimumKm: 250, description: 'A comfortable and economical choice for city rides and outstation journeys.', image: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=85', featured: true, active: true },
    { id: crypto.randomUUID(), model: 'Toyota Innova Crysta', category: 'Premium MUV', seats: 7, bags: 4, pricePerKm: 18, minimumKm: 250, description: 'Extra room and comfort for family trips and longer journeys.', image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=85', featured: true, active: true },
    { id: crypto.randomUUID(), model: 'Maruti Ertiga', category: 'Family MUV', seats: 6, bags: 3, pricePerKm: 14, minimumKm: 250, description: 'A practical family-friendly ride with generous seating.', image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=85', featured: false, active: true },
    { id: crypto.randomUUID(), model: 'Tempo Traveller', category: 'Group Travel', seats: 12, bags: 8, pricePerKm: 24, minimumKm: 250, description: 'Space for group outings, events and outstation travel.', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=85', featured: false, active: true }
  ]
};
let store;
try { store = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : initial; } catch { store = initial; }
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2)); }
if (!fs.existsSync(DATA_FILE)) save();
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "https://fonts.googleapis.com"], fontSrc: ["'self'", "https://fonts.gstatic.com"], imgSrc: ["'self'", 'data:', 'https:'], connectSrc: ["'self'"], objectSrc: ["'none'"] } } }));
app.use(express.json({ limit: '2mb' })); app.use(cookieParser());
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.use(express.static(path.join(ROOT, 'public')));
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many login attempts. Please try again in 15 minutes.' } });
const storage = multer.diskStorage({ destination: (_, __, cb) => cb(null, UPLOAD_DIR), filename: (_, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(5).toString('hex')}${path.extname(file.originalname).toLowerCase()}`) });
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_, file, cb) => cb(null, ['image/jpeg','image/png','image/webp'].includes(file.mimetype)) });
function auth(req, res, next) { try { const token = req.cookies[COOKIE]; if (!token) throw new Error('missing'); req.admin = jwt.verify(token, SECRET); next(); } catch { res.status(401).json({ error: 'Please sign in again.' }); } }
const safeSettings = () => store.settings;
app.get('/api/public', (_, res) => res.json({ settings: safeSettings(), cars: store.cars.filter(c => c.active) }));
app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const { username, password, dob } = req.body || {};
  const validUser = typeof username === 'string' && username === (process.env.ADMIN_USERNAME || 'sethji80');
  const [validPassword, validDob] = await Promise.all([bcrypt.compare(String(password || ''), process.env.ADMIN_PASSWORD_HASH), bcrypt.compare(String(dob || ''), process.env.ADMIN_DOB_HASH)]);
  if (!validUser || !validPassword || !validDob) return res.status(401).json({ error: 'Login details could not be verified.' });
  const token = jwt.sign({ role: 'admin', username }, SECRET, { expiresIn: '8h' });
  res.cookie(COOKIE, token, { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'strict', maxAge: 8 * 60 * 60 * 1000, path: '/' }); res.json({ ok: true });
});
app.post('/api/admin/logout', (_, res) => { res.clearCookie(COOKIE, { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'strict', path: '/' }); res.json({ ok: true }); });
app.get('/api/admin/me', auth, (_, res) => res.json({ ok: true }));
app.get('/api/admin/data', auth, (_, res) => res.json(store));
app.put('/api/admin/settings', auth, (req, res) => {
  const allowed = ['welcomeTitle','welcomeText','heroImage','phone','whatsapp','contactName','contactText','cityLine'];
  for (const key of allowed) if (typeof req.body[key] === 'string') store.settings[key] = req.body[key].slice(0, 2000);
  save(); res.json({ settings: store.settings });
});
app.post('/api/admin/cars', auth, (req, res) => {
  const c = cleanCar(req.body); if (!c.model) return res.status(400).json({ error: 'Enter a cab model.' });
  c.id = crypto.randomUUID(); store.cars.unshift(c); save(); res.status(201).json(c);
});
app.put('/api/admin/cars/:id', auth, (req, res) => {
  const i = store.cars.findIndex(c => c.id === req.params.id); if (i < 0) return res.status(404).json({ error: 'Cab not found.' });
  store.cars[i] = { ...store.cars[i], ...cleanCar(req.body), id: store.cars[i].id }; save(); res.json(store.cars[i]);
});
app.delete('/api/admin/cars/:id', auth, (req, res) => { store.cars = store.cars.filter(c => c.id !== req.params.id); save(); res.json({ ok: true }); });
app.post('/api/admin/upload', auth, (req, res) => upload.single('image')(req, res, err => { if (err) return res.status(400).json({ error: err.message || 'Image upload failed.' }); if (!req.file) return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image (max 5 MB).' }); res.json({ url: `/uploads/${req.file.filename}` }); }));
function cleanCar(x) { return { model: String(x.model || '').trim().slice(0,100), category: String(x.category || 'Cab').slice(0,60), seats: Math.max(1, Number(x.seats) || 4), bags: Math.max(0, Number(x.bags) || 0), pricePerKm: Math.max(0, Number(x.pricePerKm) || 0), minimumKm: Math.max(0, Number(x.minimumKm) || 0), description: String(x.description || '').slice(0,500), image: String(x.image || '').slice(0,1000), featured: Boolean(x.featured), active: x.active !== false }; }
app.get('/admin', (_, res) => res.sendFile(path.join(ROOT, 'public', 'admin.html')));
app.get('/contact', (_, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));
app.get('*', (_, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Shri Seth Ji Cab Services running at http://localhost:${PORT}`));
