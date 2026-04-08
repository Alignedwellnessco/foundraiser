import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf } from '@phosphor-icons/react';

export default function AuthCallback() {
  const navigate = useNavigate();
  const { processGoogleSession } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processSession = async () => {
      const hash = window.location.hash;
      const sessionId = new URLSearchParams(hash.substring(1)).get('session_id');

      if (sessionId) {
        try {
          const user = await processGoogleSession(sessionId);
          // Clear the hash and redirect
          window.history.replaceState(null, '', window.location.pathname);
          if (user.role === 'admin') {
            navigate('/admin', { replace: true });
          } else {
            navigate('/dashboard', { replace: true });
          }
        } catch (error) {
          console.error('OAuth error:', error);
          navigate('/login', { replace: true, state: { error: 'Authentication failed. Please try again.' } });
        }
      } else {
        navigate('/login', { replace: true });
      }
    };

    processSession();
  }, [navigate, processGoogleSession]);

  return (
    <div className="min-h-screen bg-background-base flex items-center justify-center">
      <div className="text-center">
        <Leaf className="w-16 h-16 text-brand-primary mx-auto animate-pulse" weight="duotone" />
        <p className="mt-4 text-text-muted">Completing sign in...</p>
      </div>
    </div>
  );
}
