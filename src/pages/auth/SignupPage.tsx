import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';

export function SignupPage() {
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    const { error: err, needsConfirmation } = await signUpWithEmail(
      email.trim(),
      password,
      fullName.trim()
    );
    setSubmitting(false);

    if (err) {
      setError(err);
      return;
    }
    if (needsConfirmation) {
      setConfirmationSent(true);
      return;
    }
    navigate('/onboarding');
  };

  return (
    <div className="min-h-screen bg-[#090D16] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/logo.png"
            alt="LifeOS — Plan. Track. Grow."
            className="mx-auto h-16 w-auto object-contain"
          />
          <h1 className="text-2xl font-bold tracking-tight text-white">Create your account</h1>
          <p className="text-sm text-[#9CA3AF]">Start managing your life in one place</p>
        </div>

        <Card className="space-y-5">
          {confirmationSent ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="h-10 w-10 text-[#22C55E] mx-auto" />
              <h2 className="text-lg font-semibold text-white">Check your email</h2>
              <p className="text-sm text-[#9CA3AF]">
                We sent a confirmation link to <span className="text-white">{email}</span>. Verify
                your email and then sign in.
              </p>
              <Link to="/auth/login">
                <Button variant="secondary" className="w-full mt-2">
                  Back to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                  {error}
                </div>
              )}

              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={async () => {
                  const { error: err } = await signInWithGoogle();
                  if (err) setError(err);
                }}
              >
                Continue with Google
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-[#1F2937]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#111827] px-2 text-[#6B7280]">Or with email</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <Input
                    label="Full Name"
                    type="text"
                    required
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                  />
                  <User className="h-4 w-4 text-[#6B7280] absolute left-3.5 top-[34px]" />
                </div>

                <div className="relative">
                  <Input
                    label="Email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                  />
                  <Mail className="h-4 w-4 text-[#6B7280] absolute left-3.5 top-[34px]" />
                </div>

                <div className="relative">
                  <Input
                    label="Password (min 8 chars)"
                    type="password"
                    required
                    minLength={8}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                  />
                  <Lock className="h-4 w-4 text-[#6B7280] absolute left-3.5 top-[34px]" />
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </>
          )}
        </Card>

        <p className="text-center text-sm text-[#9CA3AF]">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-medium text-[#22C55E] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
