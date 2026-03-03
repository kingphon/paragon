import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';

export function OAuthButtons() {
  const [loading, setLoading] = useState(false);

  async function handleOAuth(provider: 'github' | 'google') {
    setLoading(true);
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        onClick={() => handleOAuth('github')}
        disabled={loading}
        className="w-full"
      >
        Continue with GitHub
      </Button>
      <Button
        variant="outline"
        onClick={() => handleOAuth('google')}
        disabled={loading}
        className="w-full"
      >
        Continue with Google
      </Button>
    </div>
  );
}
