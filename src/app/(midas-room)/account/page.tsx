'use client';

import { useState } from 'react';

export default function AccountPage() {
  const [subscriber] = useState({
    plan: 'Pro',
    status: 'active',
    signalsThisMonth: 47,
    joinedAt: '2026-03-15',
    whatsapp: '+1 (555) 123-4567',
    telegram: '@midas_user',
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#E8EAF0]">My Account</h1>
        <p className="text-xs text-[#6B7280] mt-0.5">Subscription & delivery preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">Subscription</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6B7280]">Plan</span>
              <span className="text-sm font-bold text-[#C9A84C]">{subscriber.plan}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6B7280]">Status</span>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {subscriber.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6B7280]">Since</span>
              <span className="text-xs font-mono text-[#E8EAF0]">{subscriber.joinedAt}</span>
            </div>
          </div>
        </div>

        <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">This Month</h3>
          <p className="text-3xl font-bold text-[#E8EAF0] font-mono">{subscriber.signalsThisMonth}</p>
          <p className="text-xs text-[#6B7280] mt-1">signals received</p>
        </div>

        <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">Delivery Channels</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B7280]">WhatsApp</span>
              <span className="text-emerald-400">{subscriber.whatsapp}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B7280]">Telegram</span>
              <span className="text-emerald-400">{subscriber.telegram}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B7280]">Portal</span>
              <span className="text-emerald-400">Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}