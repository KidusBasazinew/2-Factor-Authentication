import type { Express } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { db } from './db/db';

type UserRow = {
   id: number;
   email: string;
   password: string;
   twofa_enabled: number;
   twofa_secret: string | null;
};

function getJwtSecret() {
   return process.env.JWT_SECRET ?? 'super_secret_key';
}

function getBearerToken(req: any): string | null {
   const header = req.headers?.authorization;
   if (!header || typeof header !== 'string') return null;
   const [scheme, token] = header.split(' ');
   if (scheme !== 'Bearer' || !token) return null;
   return token;
}

//Middle ware to require authentication
function requireAuth(req: any, res: any, next: any) {
   const token = getBearerToken(req);
   if (!token) return res.status(401).json({ error: 'Missing token' });

   try {
      const payload = jwt.verify(token, getJwtSecret()) as { id: number };
      req.userId = payload.id;
      next();
   } catch {
      return res.status(401).json({ error: 'Invalid token' });
   }
}

export function registerAuthRoutes(app: Express) {
   app.post('/api/signup', async (req, res) => {
      const { email, password } = req.body;

      if (!email || !password)
         return res.status(400).json({ error: 'Email and password required' });
      const hash = await bcrypt.hash(password, 10);

      db.run(
         'INSERT INTO users (email, password) VALUES (?, ?)',
         [email, hash],
         (err) => {
            if (err) return res.status(400).json({ error: 'User exists' });
            res.json({ message: 'User created' });
         }
      );
   });
   //Generate secret and QR code for my phone to scan and store secret temporarily on client
   app.post('/api/2fa/setup', requireAuth, (req: any, res) => {
      const secret = speakeasy.generateSecret({ length: 20 });

      if (!secret.otpauth_url) {
         return res.status(500).json({ error: 'Failed to generate 2FA URL' });
      }

      QRCode.toDataURL(secret.otpauth_url, (err, qr) => {
         if (err)
            return res
               .status(500)
               .json({ error: 'Failed to generate QR code' });
         res.json({
            qr,
            base32: secret.base32,
            otpauthUrl: secret.otpauth_url,
         });
      });
   });

   //Does the phone knows the secret?
   app.post('/api/2fa/verify', requireAuth, (req: any, res) => {
      const { token, base32 } = req.body;
      if (!token || !base32)
         return res.status(400).json({ error: 'Code and base32 required' });

      const verified = speakeasy.totp.verify({
         secret: base32,
         encoding: 'base32',
         token,
      });

      if (!verified) {
         return res.status(400).json({ error: 'Invalid code' });
      }

      db.run(
         'UPDATE users SET twofa_enabled = 1, twofa_secret = ? WHERE id = ?',
         [base32, req.userId],
         (err) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            return res.json({ message: '2FA enabled' });
         }
      );
   });

   //Login route
   app.post('/api/login', (req, res) => {
      const { email, password } = req.body;
      if (!email || !password)
         return res.status(400).json({ error: 'Email and password required' });

      db.get(
         'SELECT * FROM users WHERE email = ?',
         [email],
         async (err: Error | null, user: UserRow | undefined) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            if (!user) return res.status(401).json({ error: 'Invalid login' });

            const valid = await bcrypt.compare(password, user.password);
            if (!valid) return res.status(401).json({ error: 'Invalid login' });

            if (user.twofa_enabled) {
               const twofaToken = jwt.sign(
                  { email: user.email, stage: '2fa' },
                  getJwtSecret(),
                  { expiresIn: '5m' }
               );
               return res.json({ twofaRequired: true, twofaToken });
            }

            const token = jwt.sign({ id: user.id }, getJwtSecret(), {
               expiresIn: '7d',
            });
            res.json({ token });
         }
      );
   });

   //2FA login route
   app.post('/api/login/2fa', (req, res) => {
      const { twofaToken, code } = req.body;
      if (!twofaToken || !code)
         return res.status(400).json({ error: 'twofaToken and code required' });

      let decoded: { email: string; stage: string };
      try {
         decoded = jwt.verify(twofaToken, getJwtSecret()) as {
            email: string;
            stage: string;
         };
      } catch {
         return res.status(401).json({ error: 'Invalid twofaToken' });
      }

      if (decoded.stage !== '2fa')
         return res.status(401).json({ error: 'Invalid twofaToken' });

      db.get(
         'SELECT * FROM users WHERE email = ?',
         [decoded.email],
         (err: Error | null, user: UserRow | undefined) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            if (!user) return res.status(401).json({ error: 'Invalid login' });
            if (!user.twofa_secret)
               return res.status(400).json({ error: '2FA not set up' });

            const verified = speakeasy.totp.verify({
               secret: user.twofa_secret,
               encoding: 'base32',
               token: String(code),
            });

            if (!verified) {
               return res.status(401).json({ error: 'Invalid code' });
            }

            const jwtToken = jwt.sign({ id: user.id }, getJwtSecret(), {
               expiresIn: '7d',
            });
            res.json({ token: jwtToken });
         }
      );
   });

   app.get('/api/me', requireAuth, (req: any, res) => {
      db.get(
         'SELECT id, email, twofa_enabled FROM users WHERE id = ?',
         [req.userId],
         (err: Error | null, row: any) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            if (!row) return res.status(404).json({ error: 'Not found' });
            res.json({
               id: row.id,
               email: row.email,
               twofaEnabled: Boolean(row.twofa_enabled),
            });
         }
      );
   });
}
