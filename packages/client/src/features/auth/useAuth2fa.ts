import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';

export type Me = {
   id: number;
   email: string;
   twofaEnabled: boolean;
};

export type TwoFaSetup = {
   qr: string;
   base32: string;
   otpauthUrl?: string;
};

export type Step = 'auth' | 'twofa-login' | 'logged-in';

export function useAuth2fa() {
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

   const clearNotices = () => {
      setError(null);
      setMessage(null);
   };

   const onSignupOrLogin = async () => {
      clearNotices();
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
      clearNotices();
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

   const onBackFromTwofaLogin = () => {
      setStep('auth');
      setTwofaToken(null);
      setTwofaCode('');
      clearNotices();
   };

   const onLogout = () => {
      localStorage.removeItem('token');
      setMe(null);
      setSetup(null);
      setSetupCode('');
      setStep('auth');
      setMode('login');
      setTwofaToken(null);
      setTwofaCode('');
      clearNotices();
   };

   const onSetup2fa = async () => {
      clearNotices();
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

   const onCancelSetup2fa = () => {
      setSetup(null);
      setSetupCode('');
      clearNotices();
   };

   const onVerify2faSetup = async () => {
      if (!setup) return;
      clearNotices();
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

   return {
      state: {
         mode,
         step,
         email,
         password,
         twofaToken,
         twofaCode,
         me,
         setup,
         setupCode,
         busy,
         error,
         message,
      },
      actions: {
         setMode,
         setEmail,
         setPassword,
         setTwofaCode,
         setSetupCode,
         onSignupOrLogin,
         onVerifyLogin2fa,
         onBackFromTwofaLogin,
         onLogout,
         onSetup2fa,
         onCancelSetup2fa,
         onVerify2faSetup,
      },
   };
}
