import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: err } = await sendPasswordReset(email.trim());
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[#090D16] flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-5">
        <Link
          to="/auth/login"
          className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>

        <Card className="space-y-4">
          <h1 className="text-xl font-bold text-white">Reset your password</h1>
          {sent ? (
            <div className="space-y-3 py-2 text-center">
              <CheckCircle2 className="h-9 w-9 text-[#22C55E] mx-auto" />
              <p className="text-sm text-[#9CA3AF]">
                Password reset instructions have been sent to{' '}
                <span className="text-white">{email}</span>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                  {error}
                </div>
              )}
              <Input
                label="Account Email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Sending link...' : 'Send Reset Link'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
