import { useState } from 'react';
import { AiCoachSection } from '@/components/ai/AiCoachSection';
import { ReportsSection } from '@/components/ai/ReportsSection';

export function AiPage() {
  const [tab, setTab] = useState<'coach' | 'reports'>('coach');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Coach &amp; Reports</h1>
          <p className="text-sm text-[#9CA3AF]">Personalized insights and PDF reports from your real data</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setTab('coach')}
            className={`rounded-xl px-4 py-2 text-xs font-medium ${
              tab === 'coach'
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937]'
            }`}
          >
            AI Coach
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`rounded-xl px-4 py-2 text-xs font-medium ${
              tab === 'reports'
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937]'
            }`}
          >
            Reports
          </button>
        </div>
      </div>

      {tab === 'coach' ? <AiCoachSection /> : <ReportsSection />}
    </div>
  );
}
