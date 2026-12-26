import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { ActivityLevel, DietaryPreference, GenderOption } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { CheckCircle2, LogOut } from 'lucide-react';

export function ProfilePage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<GenderOption>('prefer_not_to_say');
  const [heightCm, setHeightCm] = useState('');
  const [currentWeight, setCurrentWeight] = useState('');
  const [targetWeight, setTargetWeight] = useState('');
  const [dietaryPref, setDietaryPref] = useState<DietaryPreference>('vegetarian');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [wakeUpTime, setWakeUpTime] = useState('06:30');
  const [sleepTime, setSleepTime] = useState('22:30');
  const [workSchedule, setWorkSchedule] = useState('');
  const [collegeSchedule, setCollegeSchedule] = useState('');
  const [gymSchedule, setGymSchedule] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setAge(profile.age?.toString() || '');
    setGender(profile.gender || 'prefer_not_to_say');
    setHeightCm(profile.height_cm?.toString() || '');
    setCurrentWeight(profile.current_weight_kg?.toString() || '');
    setTargetWeight(profile.target_weight_kg?.toString() || '');
    setDietaryPref(profile.dietary_preference || 'vegetarian');
    setActivityLevel(profile.activity_level || 'moderate');
    setWakeUpTime(profile.wake_up_time || '06:30');
    setSleepTime(profile.sleep_time || '22:30');
    setWorkSchedule(profile.work_schedule || '');
    setCollegeSchedule(profile.college_schedule || '');
    setGymSchedule(profile.gym_schedule || '');
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSavedMsg(null);
    setSaving(true);

    const { error: err } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        age: age ? Number(age) : null,
        gender,
        height_cm: heightCm ? Number(heightCm) : null,
        current_weight_kg: currentWeight ? Number(currentWeight) : null,
        target_weight_kg: targetWeight ? Number(targetWeight) : null,
        dietary_preference: dietaryPref,
        activity_level: activityLevel,
        wake_up_time: wakeUpTime || null,
        sleep_time: sleepTime || null,
        work_schedule: workSchedule.trim() || null,
        college_schedule: collegeSchedule.trim() || null,
        gym_schedule: gymSchedule.trim() || null,
      })
      .eq('user_id', user.id);

    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    await refreshProfile();
    setSavedMsg('Profile updated.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Profile & Preferences</h1>
          <p className="text-sm text-[#9CA3AF]">{user?.email}</p>
        </div>
        <Button variant="outline" size="sm" onClick={signOut} className="md:hidden">
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>

      <Card>
        <form onSubmit={handleSave} className="space-y-5">
          {error && (
            <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
              {error}
            </div>
          )}
          {savedMsg && (
            <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-3 text-xs text-[#22C55E] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Age"
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#9CA3AF]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderOption)}
                className="h-11 w-full rounded-xl px-3.5 text-sm"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <Input
              label="Height (cm)"
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
            <Input
              label="Current Weight (kg)"
              type="number"
              step="0.1"
              value={currentWeight}
              onChange={(e) => setCurrentWeight(e.target.value)}
            />
            <Input
              label="Target Weight (kg)"
              type="number"
              step="0.1"
              value={targetWeight}
              onChange={(e) => setTargetWeight(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#9CA3AF]">Dietary Preference</label>
              <select
                value={dietaryPref}
                onChange={(e) => setDietaryPref(e.target.value as DietaryPreference)}
                className="h-11 w-full rounded-xl px-3.5 text-sm"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="non_vegetarian">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#9CA3AF]">Activity Level</label>
              <select
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="h-11 w-full rounded-xl px-3.5 text-sm"
              >
                <option value="sedentary">Sedentary</option>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="active">Active</option>
                <option value="very_active">Very Active</option>
              </select>
            </div>
            <Input
              label="Wake-up Time"
              type="time"
              value={wakeUpTime}
              onChange={(e) => setWakeUpTime(e.target.value)}
            />
            <Input
              label="Sleep Time"
              type="time"
              value={sleepTime}
              onChange={(e) => setSleepTime(e.target.value)}
            />
            <Input
              label="Work Schedule"
              value={workSchedule}
              onChange={(e) => setWorkSchedule(e.target.value)}
            />
            <Input
              label="College Schedule"
              value={collegeSchedule}
              onChange={(e) => setCollegeSchedule(e.target.value)}
            />
            <Input
              label="Gym Schedule"
              value={gymSchedule}
              onChange={(e) => setGymSchedule(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
