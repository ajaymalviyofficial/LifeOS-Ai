import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckSquare, Droplets, Scale, Moon, Utensils, Flame } from 'lucide-react';
import { DailyTasksSection } from '@/components/track/DailyTasksSection';
import { WaterSection } from '@/components/track/WaterSection';
import { WeightSection } from '@/components/track/WeightSection';
import { SleepSection } from '@/components/track/SleepSection';
import { FoodSection } from '@/components/track/FoodSection';
import { HabitsSection } from '@/components/track/HabitsSection';
import { cn } from '@/lib/utils';

type TrackTab = 'tasks' | 'water' | 'weight' | 'sleep' | 'food' | 'habits';

const TABS: { id: TrackTab; label: string; icon: typeof CheckSquare }[] = [
  { id: 'tasks', label: 'Daily Tasks', icon: CheckSquare },
  { id: 'water', label: 'Water', icon: Droplets },
  { id: 'weight', label: 'Weight', icon: Scale },
  { id: 'sleep', label: 'Sleep', icon: Moon },
  { id: 'food', label: 'Food', icon: Utensils },
  { id: 'habits', label: 'Habits', icon: Flame },
];

export function TrackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = (searchParams.get('tab') as TrackTab) || 'tasks';
  const [activeTab, setActiveTab] = useState<TrackTab>(
    TABS.some((t) => t.id === initial) ? initial : 'tasks'
  );

  const selectTab = (tab: TrackTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Track</h1>
        <p className="text-sm text-[#9CA3AF]">Manage your daily tasks, water, weight, and sleep</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => selectTab(t.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors',
              activeTab === t.id
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937] hover:text-white'
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'tasks' && <DailyTasksSection />}
      {activeTab === 'water' && <WaterSection />}
      {activeTab === 'weight' && <WeightSection />}
      {activeTab === 'sleep' && <SleepSection />}
      {activeTab === 'food' && <FoodSection />}
      {activeTab === 'habits' && <HabitsSection />}
    </div>
  );
}
