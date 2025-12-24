import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

type Me = {
   id: number;
   email: string;
   twofaEnabled: boolean;
};

type TwoFaSetup = {
   qr: string;
   base32: string;
   otpauthUrl?: string;
};

type Step = 'auth' | 'twofa-login' | 'logged-in';

export default function Login() {
   const [mode, setMode] = useState<'login' | 'signup'>('login');
   const [step, setStep] = useState<Step>('auth');

   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');

   const [twofaToken, setTwofaToken] = useState<string | null>(null);
   const [twofaCode, setTwofaCode] = useState('');

   const [me, setMe] = useState<Me | null>(null);
   const [setup, setSetup] = useState<TwoFaSetup | null>(null);
   const [setupCode, setSetupCode] = useState('');

   const [busy, setBusy] = useState(false);
   const [error, setError] = useState<string | null>(null);
   const [message, setMessage] = useState<string | null>(null);

   const hasToken = useMemo(() => Boolean(localStorage.getItem('token')), []);

   useEffect(() => {
      if (!hasToken) return;

      void (async () => {
         try {
            const res = await api.get('/api/me');
            setMe(res.data);
            setStep('logged-in');
         } catch {
            localStorage.removeItem('token');
         }
      })();
   }, [hasToken]);

   const onSignupOrLogin = async () => {
      setError(null);
      setMessage(null);
      setBusy(true);
      try {
         if (mode === 'signup') {
            await api.post('/api/signup', { email, password });
            setMessage('Account created. Now log in.');
            setMode('login');
            return;
         }

         const res = await api.post('/api/login', { email, password });
         if (res.data?.twofaRequired) {
            setTwofaToken(res.data.twofaToken);
            setStep('twofa-login');
            return;
         }

         localStorage.setItem('token', res.data.token);
         const meRes = await api.get('/api/me');
         setMe(meRes.data);
         setStep('logged-in');
      } catch (err: any) {
         setError(err?.response?.data?.error ?? 'Request failed');
      } finally {
         setBusy(false);
      }
   };

   const onVerifyLogin2fa = async () => {
      if (!twofaToken) return;
      setError(null);
      setMessage(null);
      setBusy(true);
      try {
         const res = await api.post('/api/login/2fa', {
            twofaToken,
            code: twofaCode,
         });
         localStorage.setItem('token', res.data.token);
         const meRes = await api.get('/api/me');
         setMe(meRes.data);
         setStep('logged-in');
         setTwofaToken(null);
         setTwofaCode('');
      } catch (err: any) {
         setError(err?.response?.data?.error ?? 'Request failed');
      } finally {
         setBusy(false);
      }
   };

   const onLogout = () => {
      localStorage.removeItem('token');
      setMe(null);
      setSetup(null);
      setSetupCode('');
      setStep('auth');
      setMode('login');
      setError(null);
      setMessage(null);
   };

   const onSetup2fa = async () => {
      setError(null);
      setMessage(null);
      setBusy(true);
      try {
         const res = await api.post('/api/2fa/setup');
         setSetup(res.data);
         setMessage(
            'Scan the QR with Google Authenticator, then enter the 6-digit code.'
         );
      } catch (err: any) {
         setError(err?.response?.data?.error ?? 'Request failed');
      } finally {
         setBusy(false);
      }
   };

   const onVerify2faSetup = async () => {
      if (!setup) return;
      setError(null);
      setMessage(null);
      setBusy(true);
      try {
         await api.post('/api/2fa/verify', {
            base32: setup.base32,
            token: setupCode,
         });
         const meRes = await api.get('/api/me');
         setMe(meRes.data);
         setSetup(null);
         setSetupCode('');
         setMessage('2FA enabled. Next login will require a code.');
      } catch (err: any) {
         setError(err?.response?.data?.error ?? 'Request failed');
      } finally {
         setBusy(false);
      }
   };

   const inputClass =
      'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none';

   return (
      <div className="min-h-screen flex items-center justify-center p-6">
         <div className="w-full max-w-md space-y-4">
            <h1 className="text-xl font-semibold">Auth + 2FA</h1>

            {error && <div className="text-sm">Error: {error}</div>}
            {message && <div className="text-sm">{message}</div>}

            {step === 'auth' && (
               <div className="space-y-3">
                  <div className="flex gap-2">
                     <Button
                        type="button"
                        variant={mode === 'login' ? 'default' : 'outline'}
                        onClick={() => setMode('login')}
                     >
                        Login
                     </Button>
                     <Button
                        type="button"
                        variant={mode === 'signup' ? 'default' : 'outline'}
                        onClick={() => setMode('signup')}
                     >
                        Sign up
                     </Button>
                  </div>

                  <input
                     className={inputClass}
                     placeholder="Email"
                     value={email}
                     onChange={(e) => setEmail(e.target.value)}
                     autoComplete="email"
                  />
                  <input
                     className={inputClass}
                     placeholder="Password"
                     type="password"
                     value={password}
                     onChange={(e) => setPassword(e.target.value)}
                     autoComplete={
                        mode === 'signup' ? 'new-password' : 'current-password'
                     }
                  />

                  <Button
                     type="button"
                     disabled={busy}
                     onClick={onSignupOrLogin}
                  >
                     {busy
                        ? 'Please wait…'
                        : mode === 'signup'
                          ? 'Create account'
                          : 'Login'}
                  </Button>
               </div>
            )}

            {step === 'twofa-login' && (
               <div className="space-y-3">
                  <div className="text-sm">
                     Enter the 6-digit code from Google Authenticator.
                  </div>
                  <input
                     className={inputClass}
                     placeholder="123456"
                     value={twofaCode}
                     onChange={(e) => setTwofaCode(e.target.value)}
                     inputMode="numeric"
                  />
                  <div className="flex gap-2">
                     <Button
                        type="button"
                        disabled={busy}
                        onClick={onVerifyLogin2fa}
                     >
                        Verify
                     </Button>
                     <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                           setStep('auth');
                           setTwofaToken(null);
                           setTwofaCode('');
                        }}
                     >
                        Back
                     </Button>
                  </div>
               </div>
            )}

            {step === 'logged-in' && me && (
               <div className="space-y-4">
                  <div className="text-sm">
                     Logged in as{' '}
                     <span className="font-medium">{me.email}</span>
                  </div>
                  <div className="text-sm">
                     2FA: {me.twofaEnabled ? 'Enabled' : 'Disabled'}
                  </div>

                  {!me.twofaEnabled && (
                     <Button type="button" disabled={busy} onClick={onSetup2fa}>
                        Enable 2FA
                     </Button>
                  )}

                  {setup && (
                     <div className="space-y-3">
                        <img
                           src={setup.qr}
                           alt="2FA QR"
                           className="w-56 h-56 border rounded"
                        />
                        <div className="text-xs break-all">
                           Secret: {setup.base32}
                        </div>
                        <input
                           className={inputClass}
                           placeholder="6-digit code"
                           value={setupCode}
                           onChange={(e) => setSetupCode(e.target.value)}
                           inputMode="numeric"
                        />
                        <div className="flex gap-2">
                           <Button
                              type="button"
                              disabled={busy}
                              onClick={onVerify2faSetup}
                           >
                              Verify & Enable
                           </Button>
                           <Button
                              type="button"
                              variant="outline"
                              disabled={busy}
                              onClick={() => {
                                 setSetup(null);
                                 setSetupCode('');
                              }}
                           >
                              Cancel
                           </Button>
                        </div>
                     </div>
                  )}

                  <Button type="button" variant="outline" onClick={onLogout}>
                     Logout
                  </Button>
               </div>
            )}
         </div>
      </div>
   );
}
