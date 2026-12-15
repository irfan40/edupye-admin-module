/**
 * Starts the isolated stack for the admin QA suite and seeds it. Returns the teardown.
 *
 * Safety:
 *  - Refuses to start if anything already listens on :5000 or :5174 (never test against a real local server).
 *  - MongoDB is mongodb-memory-server on 127.0.0.1; the URI is checked before any write.
 *  - The backend gets random secrets, blank mail/AI settings and obviously fake PAYMENT_* values. Its own .env is
 *    loaded for unset variables (config/gemini_config.ts), so every PAYMENT_* and mail variable is set explicitly.
 *  - Account passwords are random per run and live only in this process's environment (inherited by the workers).
 */
import { spawn, spawnSync, type ChildProcess } from 'child_process';
import { createRequire } from 'module';
import crypto from 'crypto';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ADMIN = path.resolve(__dirname, '..');
const BACKEND = path.resolve(ADMIN, '../edupye-backend');
const LOCAL = path.join(__dirname, '.local');
const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const portInUse = (port: number) =>
  new Promise<boolean>((resolve) => {
    const s = net.connect({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });
const rnd = (n = 24) => crypto.randomBytes(n).toString('hex');
const password = () => `Qa-${rnd(10)}-X9!`;

async function waitFor(url: string, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

export default async function globalSetup() {
  if (!fs.existsSync(path.join(BACKEND, 'src/server.ts'))) throw new Error(`EduPye backend not found at ${BACKEND}`);
  for (const port of [5000, 5174]) {
    if (await portInUse(port)) throw new Error(`Port ${port} is already in use. Stop that server first: this suite only runs against its own throwaway stack.`);
  }
  fs.mkdirSync(path.join(LOCAL, 'logs'), { recursive: true });

  const req = createRequire(BACKEND + '/');
  const { MongoMemoryServer } = req('mongodb-memory-server');
  const mongo = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  const uri: string = mongo.getUri('edupye_admin_qa');
  if (!uri.startsWith('mongodb://127.0.0.1')) throw new Error('Refusing to run: the database is not the local in-memory one.');

  const qrPath = path.join(LOCAL, 'qa-qr.png');
  fs.writeFileSync(qrPath, Buffer.from(PNG_1X1, 'base64'));
  const backendEnv: NodeJS.ProcessEnv = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP, USERPROFILE: process.env.USERPROFILE,
    NODE_ENV: 'development', PORT: '5000',
    // The suite signs in through the UI many times; the limiter itself is covered by the backend tests.
    RATE_LIMIT_AUTH_PER_10_MIN: '1000', MONGODB_URI: uri,
    JWT_SECRET: rnd(32), EDUPYE_SSO_SECRET: rnd(32), UPLOAD_LINK_SECRET: rnd(32),
    GOOGLE_CLIENT_ID: 'local-qa.apps.googleusercontent.com', FRONTEND_URL: 'http://localhost:5173',
    ALLOWED_CORS_ORIGINS: 'http://localhost:5174', ENABLE_MOCK_GOOGLE_AUTH: 'false', AUTO_APPROVE_TUITION_DEV: 'false',
    GEMINI_API_KEY: '', MAIL_FROM: '', SES_REGION: '', AWS_REGION: '', DOTENV_CONFIG_PATH: 'nonexistent.env',
    // Obviously fake payment details (the backend would otherwise read the real ones from its .env).
    PAYMENT_ACCOUNT_HOLDER: 'QA Test Account', PAYMENT_BANK_NAME: 'QA Test Bank', PAYMENT_ACCOUNT_NUMBER: '000111222333',
    PAYMENT_IFSC: 'QATS0000001', PAYMENT_UPI_ID: 'qa.test@upi', PAYMENT_INSTRUCTIONS: 'QA only', PAYMENT_QR_IMAGE_PATH: qrPath,
  };

  const children: ChildProcess[] = [];
  const log = (name: string) => fs.createWriteStream(path.join(LOCAL, 'logs', `${name}.log`));
  const be = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'src/server.ts'], { cwd: BACKEND, env: backendEnv });
  be.stdout?.pipe(log('backend'));
  be.stderr?.pipe(log('backend-err'));
  children.push(be);
  // QA_BUILD=1 tests the production build served with the production security headers (vite preview).
  const feEnv = { ...process.env, VITE_API_URL: 'http://localhost:5000', VITE_MAIN_FRONTEND_URL: 'http://localhost:5173' };
  if (process.env.QA_BUILD === '1') {
    const built = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { cwd: ADMIN, env: feEnv, encoding: 'utf8' });
    if (built.status !== 0) throw new Error('Production build failed: ' + (built.stderr || '').slice(-500));
  }
  const feArgs = process.env.QA_BUILD === '1' ? ['preview', '--port', '5174', '--strictPort'] : ['--port', '5174', '--strictPort'];
  const fe = spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...feArgs], { cwd: ADMIN, env: feEnv });
  fe.stdout?.pipe(log('admin'));
  fe.stderr?.pipe(log('admin-err'));
  children.push(fe);

  const teardown = async () => {
    for (const c of children) c.kill();
    await mongo.stop();
  };
  try {
    if (!(await waitFor('http://127.0.0.1:5000/api/health', 180)) || !(await waitFor('http://localhost:5174/', 120))) {
      throw new Error(`The throwaway stack did not start; see ${path.join(LOCAL, 'logs')}`);
    }

    // Accounts. Passwords are random and only kept in this process's environment.
    const creds = {
      QA_SUPER_USER: 'qa.super', QA_SUPER_PW: password(),
      QA_ADMIN_USER: 'qa.admin', QA_ADMIN_PW: password(),
      QA_OPS_USER: 'qa.ops', QA_OPS_PW: password(),
      QA_STAFF_USER: 'qa.staff', QA_STAFF_PW: password(),
      QA_LOCKED_USER: 'qa.locked', QA_LOCKED_PW: password(),
      QA_MONGO_URI: uri,
    };
    const sa = spawnSync(
      process.execPath,
      ['node_modules/tsx/dist/cli.mjs', 'src/scripts/create_super_admin.ts', '--email', 'qa.super@qa.test', '--username', creds.QA_SUPER_USER, '--name', 'QA Super', '--password-stdin'],
      { cwd: BACKEND, input: `${creds.QA_SUPER_PW}\n`, env: { ...backendEnv }, encoding: 'utf8' }
    );
    if (sa.status !== 0) throw new Error(`Could not create the QA Super Admin: ${(sa.stderr || sa.stdout || '').split('\n').filter((l) => !/password/i.test(l)).join(' ').slice(0, 300)}`);

    const mongoose = req('mongoose');
    const bcrypt = req('bcryptjs');
    await mongoose.connect(uri);
    const users = mongoose.connection.db.collection('users');
    const now = new Date();
    const admin = async (username: string, pw: string, role: string, extra: Record<string, unknown> = {}) => {
      const hash = await bcrypt.hash(pw, 10);
      await users.insertOne({
        email: `${username}@qa.test`, username, name: username, displayName: username, userId: `QA-${username.toUpperCase()}`,
        role, adminRole: role, status: 'Active', password: hash, passwordHash: hash, tokenVersion: 0, createdAt: now, updatedAt: now, ...extra,
      });
    };
    await admin(creds.QA_ADMIN_USER, creds.QA_ADMIN_PW, 'Admin');
    await admin(creds.QA_OPS_USER, creds.QA_OPS_PW, 'Tuition Operations Admin');
    await admin(creds.QA_STAFF_USER, creds.QA_STAFF_PW, 'Staff');
    await admin(creds.QA_LOCKED_USER, creds.QA_LOCKED_PW, 'Admin', { status: 'Locked', lockoutReason: 'QA locked account' });
    await mongoose.disconnect();

    Object.assign(process.env, creds);
  } catch (err) {
    await teardown();
    throw err;
  }
  return teardown;
}
