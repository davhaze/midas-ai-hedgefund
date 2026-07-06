'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push('/pipeline');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0C10]">
      <div className="w-full max-w-sm p-8 bg-[#111318] rounded-lg border border-[#1E2330]">
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-[#E8EAF0]">Midas AI</h1>
          <p className="text-xs text-[#6B7280]">Hedge Fund Command Center</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-[#6B7280] block mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-[#0A0C10] border border-[#1E2330] rounded text-sm text-[#E8EAF0] focus:outline-none focus:border-[#C9A84C] transition-colors"
              required
            />
          </div>
          <div>
            <label className="text-xs text-[#6B7280] block mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-[#0A0C10] border border-[#1E2330] rounded text-sm text-[#E8EAF0] focus:outline-none focus:border-[#C9A84C] transition-colors"
              required
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-[#C9A84C] text-[#0A0C10] text-sm font-semibold rounded hover:bg-[#C9A84C]/90 transition-colors disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Enter Command Center'}
          </button>
        </form>
      </div>
    </div>
  );
}