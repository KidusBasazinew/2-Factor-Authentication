import { Auth2faView } from '@/features/auth/Auth2faView';
import { useAuth2fa } from '@/features/auth/useAuth2fa';

export default function Login() {
   const flow = useAuth2fa();
   return <Auth2faView state={flow.state} actions={flow.actions} />;
}
