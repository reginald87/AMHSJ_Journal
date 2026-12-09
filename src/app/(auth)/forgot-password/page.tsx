'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';
import { ArrowLeft, Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setSent(true);
      toast.success('If the account exists, a reset link was sent.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-6">
        <Link href="/login" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-900 dark:hover:text-white mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to login
        </Link>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Forgot password</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1 mb-6">Enter your email and we&apos;ll send a reset link.</p>
        {sent ? (
          <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 text-sm flex gap-3">
            <Mail className="w-5 h-5 flex-shrink-0" />
            <p>If an account exists for <span className="font-medium">{email}</span>, a password reset link has been sent.</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            <Button type="submit" className="w-full" loading={loading}>Send reset link</Button>
          </form>
        )}
      </div>
    </div>
  );
}
