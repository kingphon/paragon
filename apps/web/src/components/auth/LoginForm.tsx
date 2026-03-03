import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OAuthButtons } from './OAuthButtons';

export function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      navigate('/quests');
    }
  }

  return (
    <Card className="w-full max-w-md border-rpg-border/30">
      <CardHeader className="text-center">
        <h1 className="font-heading text-3xl text-rpg-gold">QuestLog</h1>
        <CardTitle className="text-lg text-rpg-parchment/70">
          Welcome back, Adventurer
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-rpg-border/20" />
          <span className="text-xs text-rpg-parchment/40">or</span>
          <div className="h-px flex-1 bg-rpg-border/20" />
        </div>

        <OAuthButtons />

        <p className="mt-4 text-center text-sm text-rpg-parchment/50">
          New adventurer?{' '}
          <Link to="/signup" className="text-rpg-gold hover:underline">
            Create account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
