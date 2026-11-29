import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ADMIN_EMAIL = (process.env.ALLOWED_ADMIN_EMAIL || 'wekslei8@gmail.com').trim().toLowerCase();

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });
const adminAuth = getAuth(adminApp);

interface AdminRequest extends Request {
  adminUser?: DecodedIdToken;
}

async function requireAdmin(req: AdminRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação ausente.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Token inválido.' });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = String(decoded.email || '').trim().toLowerCase();
    const verified = decoded.email_verified === true;

    if (!email || email !== ALLOWED_ADMIN_EMAIL || !verified) {
      return res.status(403).json({
        error: `Acesso negado. Apenas a conta Google autorizada (${ALLOWED_ADMIN_EMAIL}) pode acessar o painel administrativo.`,
      });
    }

    req.adminUser = decoded;
    return next();
  } catch (err) {
    console.error('Erro ao validar token Firebase no servidor:', err);
    return res.status(401).json({ error: 'Sessão Google expirada ou inválida.' });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      provider: 'firebase',
      projectId: firebaseConfig.projectId,
      timestamp: new Date().toISOString(),
    });
  });

  // Validação server-side da identidade Google e permissão administrativa exclusiva
  app.get('/api/admin/me', requireAdmin, (req: AdminRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authorized: true,
      uid: req.adminUser?.uid || '',
      email: req.adminUser?.email || ALLOWED_ADMIN_EMAIL,
      name: req.adminUser?.name || 'Administrador',
    });
  });

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist'));
  if (isProd) {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`VoltHub server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
