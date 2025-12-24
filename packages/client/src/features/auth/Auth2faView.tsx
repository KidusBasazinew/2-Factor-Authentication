import { Button } from '@/components/ui/button';
import type { Me, Step, TwoFaSetup } from './useAuth2fa';

type Props = {
   state: {
      mode: 'login' | 'signup';
      step: Step;
      email: string;
      password: string;
      twofaToken: string | null;
      twofaCode: string;
      me: Me | null;
      setup: TwoFaSetup | null;
      setupCode: string;
      busy: boolean;
      error: string | null;
      message: string | null;
   };
   actions: {
      setMode: (mode: 'login' | 'signup') => void;
      setEmail: (value: string) => void;
      setPassword: (value: string) => void;
      setTwofaCode: (value: string) => void;
      setSetupCode: (value: string) => void;
      onSignupOrLogin: () => void;
      onVerifyLogin2fa: () => void;
      onBackFromTwofaLogin: () => void;
      onLogout: () => void;
      onSetup2fa: () => void;
      onCancelSetup2fa: () => void;
      onVerify2faSetup: () => void;
   };
};

export function Auth2faView({ state, actions }: Props) {
   const inputClass =
      'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none';

   return (
      <div className="min-h-screen flex items-center justify-center p-6">
         <div className="w-full max-w-md space-y-4">
            <h1 className="text-xl font-semibold">Auth + 2FA</h1>

            {state.error && <div className="text-sm">Error: {state.error}</div>}
            {state.message && <div className="text-sm">{state.message}</div>}

            {state.step === 'auth' && (
               <div className="space-y-3">
                  <div className="flex gap-2">
                     <Button
                        type="button"
                        variant={state.mode === 'login' ? 'default' : 'outline'}
                        onClick={() => actions.setMode('login')}
                     >
                        Login
                     </Button>
                     <Button
                        type="button"
                        variant={
                           state.mode === 'signup' ? 'default' : 'outline'
                        }
                        onClick={() => actions.setMode('signup')}
                     >
                        Sign up
                     </Button>
                  </div>

                  <input
                     className={inputClass}
                     placeholder="Email"
                     value={state.email}
                     onChange={(e) => actions.setEmail(e.target.value)}
                     autoComplete="email"
                  />
                  <input
                     className={inputClass}
                     placeholder="Password"
                     type="password"
                     value={state.password}
                     onChange={(e) => actions.setPassword(e.target.value)}
                     autoComplete={
                        state.mode === 'signup'
                           ? 'new-password'
                           : 'current-password'
                     }
                  />

                  <Button
                     type="button"
                     disabled={state.busy}
                     onClick={actions.onSignupOrLogin}
                  >
                     {state.busy
                        ? 'Please wait…'
                        : state.mode === 'signup'
                          ? 'Create account'
                          : 'Login'}
                  </Button>
               </div>
            )}

            {state.step === 'twofa-login' && (
               <div className="space-y-3">
                  <div className="text-sm">
                     Enter the 6-digit code from Google Authenticator.
                  </div>
                  <input
                     className={inputClass}
                     placeholder="123456"
                     value={state.twofaCode}
                     onChange={(e) => actions.setTwofaCode(e.target.value)}
                     inputMode="numeric"
                  />
                  <div className="flex gap-2">
                     <Button
                        type="button"
                        disabled={state.busy}
                        onClick={actions.onVerifyLogin2fa}
                     >
                        Verify
                     </Button>
                     <Button
                        type="button"
                        variant="outline"
                        disabled={state.busy}
                        onClick={actions.onBackFromTwofaLogin}
                     >
                        Back
                     </Button>
                  </div>
               </div>
            )}

            {state.step === 'logged-in' && state.me && (
               <div className="space-y-4">
                  <div className="text-sm">
                     Logged in as{' '}
                     <span className="font-medium">{state.me.email}</span>
                  </div>
                  <div className="text-sm">
                     2FA: {state.me.twofaEnabled ? 'Enabled' : 'Disabled'}
                  </div>

                  {!state.me.twofaEnabled && (
                     <Button
                        type="button"
                        disabled={state.busy}
                        onClick={actions.onSetup2fa}
                     >
                        Enable 2FA
                     </Button>
                  )}

                  {state.setup && (
                     <div className="space-y-3">
                        <img
                           src={state.setup.qr}
                           alt="2FA QR"
                           className="w-56 h-56 border rounded"
                        />
                        <div className="text-xs break-all">
                           Secret: {state.setup.base32}
                        </div>
                        <input
                           className={inputClass}
                           placeholder="6-digit code"
                           value={state.setupCode}
                           onChange={(e) =>
                              actions.setSetupCode(e.target.value)
                           }
                           inputMode="numeric"
                        />
                        <div className="flex gap-2">
                           <Button
                              type="button"
                              disabled={state.busy}
                              onClick={actions.onVerify2faSetup}
                           >
                              Verify & Enable
                           </Button>
                           <Button
                              type="button"
                              variant="outline"
                              disabled={state.busy}
                              onClick={actions.onCancelSetup2fa}
                           >
                              Cancel
                           </Button>
                        </div>
                     </div>
                  )}

                  <Button
                     type="button"
                     variant="outline"
                     onClick={actions.onLogout}
                  >
                     Logout
                  </Button>
               </div>
            )}
         </div>
      </div>
   );
}
