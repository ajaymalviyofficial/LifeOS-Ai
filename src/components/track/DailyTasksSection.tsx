import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  AlertTriangle,
  Bell,
  Repeat,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { DailyTask, Goal, TaskCategory, TaskPriority, TaskRecurrence } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

const CATEGORIES: TaskCategory[] = ['Personal', 'Office', 'Health', 'Gym', 'Study', 'Finance', 'Other'];
const PRIORITIES: TaskPriority[] = ['high', 'medium', 'low'];

type TaskView = 'today' | 'upcoming' | 'pending' | 'completed';

export function DailyTasksSection() {
  const { user, profile } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<TaskView>('today');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lastDeletedTask, setLastDeletedTask] = useState<DailyTask | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    const [tasksRes, goalsRes] = await Promise.all([
      supabase
        .from('daily_tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('due_date', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('goals').select('*').eq('user_id', user.id).eq('status', 'active'),
    ]);

    if (tasksRes.error) setError(tasksRes.error.message);
    if (tasksRes.data) setTasks(tasksRes.data as DailyTask[]);
    if (goalsRes.data) setGoals(goalsRes.data as Goal[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setPriority('medium');
    setDueDate(today);
    setDueTime('');
    setRecurrence('none');
    setReminderEnabled(false);
    setShowForm(false);
  };

  const handleEdit = (task: DailyTask) => {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description || '');
    setCategory(task.category);
    setPriority(task.priority);
    setDueDate(task.due_date);
    setDueTime(task.due_time || '');
    setRecurrence(task.recurrence);
    setReminderEnabled(task.reminder_enabled);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    setSaving(true);
    setError(null);

    const payload = {
      user_id: user.id,
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      due_date: dueDate || today,
      due_time: dueTime || null,
      recurrence,
      reminder_enabled: reminderEnabled,
    };

    const res = editingId
      ? await supabase.from('daily_tasks').update(payload).eq('id', editingId).eq('user_id', user.id)
      : await supabase.from('daily_tasks').insert(payload);

    setSaving(false);
    if (res.error) {
      setError(res.error.message);
      return;
    }
    resetForm();
    loadData();
  };

  const toggleComplete = async (task: DailyTask) => {
    if (!user) return;
    const nextDone = !task.is_completed;
    const { error: err } = await supabase
      .from('daily_tasks')
      .update({
        is_completed: nextDone,
        completed_at: nextDone ? new Date().toISOString() : null,
      })
      .eq('id', task.id)
      .eq('user_id', user.id);

    if (err) {
      setError(err.message);
      return;
    }

    // If recurring and just marked completed, schedule next occurrence
    if (nextDone && task.recurrence !== 'none') {
      const base = new Date(task.due_date + 'T00:00:00');
      base.setDate(base.getDate() + (task.recurrence === 'daily' ? 1 : 7));
      const nextDate = base.toISOString().slice(0, 10);
      await supabase.from('daily_tasks').insert({
        user_id: user.id,
        title: task.title,
        description: task.description,
        category: task.category,
        priority: task.priority,
        due_date: nextDate,
        due_time: task.due_time,
        recurrence: task.recurrence,
        reminder_enabled: task.reminder_enabled,
        is_completed: false,
      });
    }

    loadData();
  };

  const handleDelete = async (task: DailyTask) => {
    if (!user) return;
    const { error: err } = await supabase
      .from('daily_tasks')
      .delete()
      .eq('id', task.id)
      .eq('user_id', user.id);
    if (err) {
      setError(err.message);
      return;
    }
    setConfirmDeleteId(null);
    setLastDeletedTask(task);
    loadData();
  };

  const handleRestore = async () => {
    if (!user || !lastDeletedTask) return;
    const { error: err } = await supabase.from('daily_tasks').insert({
      user_id: user.id,
      title: lastDeletedTask.title,
      description: lastDeletedTask.description,
      category: lastDeletedTask.category,
      priority: lastDeletedTask.priority,
      due_date: lastDeletedTask.due_date,
      due_time: lastDeletedTask.due_time,
      recurrence: lastDeletedTask.recurrence,
      is_completed: lastDeletedTask.is_completed,
      completed_at: lastDeletedTask.completed_at,
      reminder_enabled: lastDeletedTask.reminder_enabled,
    });
    if (err) setError(err.message);
    setLastDeletedTask(null);
    loadData();
  };

  const todayTasks = useMemo(() => tasks.filter((t) => t.due_date === today), [tasks, today]);
  const todayDone = useMemo(() => todayTasks.filter((t) => t.is_completed).length, [todayTasks]);
  const completionPct = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    switch (view) {
      case 'today':
        return tasks.filter((t) => t.due_date === today);
      case 'upcoming':
        return tasks.filter((t) => t.due_date > today && !t.is_completed);
      case 'pending':
        return tasks.filter((t) => !t.is_completed);
      case 'completed':
        return tasks.filter((t) => t.is_completed);
    }
  }, [tasks, view, today]);

  // Goal-aware task suggestions (user clicks to add; never auto-completed)
  const suggestions = useMemo(() => {
    const items: { title: string; category: TaskCategory; priority: TaskPriority }[] = [];
    if (goals.some((g) => g.goal_type === 'weight_loss' || g.goal_type === 'improve_fitness')) {
      items.push({ title: '30-min brisk walk or workout', category: 'Gym', priority: 'high' });
    }
    if (profile?.gym_schedule) {
      items.push({ title: `Gym session (${profile.gym_schedule})`, category: 'Gym', priority: 'medium' });
    }
    if (goals.some((g) => g.goal_type === 'build_discipline')) {
      items.push({ title: 'Plan tomorrow before sleep', category: 'Personal', priority: 'medium' });
    }
    items.push({ title: 'Review daily expenses in INR', category: 'Finance', priority: 'low' });
    return items.filter((s) => !todayTasks.some((t) => t.title.toLowerCase() === s.title.toLowerCase()));
  }, [goals, profile, todayTasks]);

  const addSuggestedTask = async (s: { title: string; category: TaskCategory; priority: TaskPriority }) => {
    if (!user) return;
    await supabase.from('daily_tasks').insert({
      user_id: user.id,
      title: s.title,
      category: s.category,
      priority: s.priority,
      due_date: today,
      recurrence: 'none',
    });
    loadData();
  };

  return (
    <div className="space-y-4">
      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Daily Tasks</h2>
          <p className="text-xs text-[#9CA3AF]">
            Today: {todayDone}/{todayTasks.length} completed ({completionPct}%)
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showForm ? 'Close' : 'New Task'}
        </Button>
      </Card>

      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {lastDeletedTask && (
        <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-[#38BDF8] flex items-center justify-between gap-2">
          <span>Deleted &quot;{lastDeletedTask.title}&quot;.</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRestore}
              className="font-semibold underline hover:text-white"
            >
              Restore Task
            </button>
            <button
              type="button"
              onClick={() => setLastDeletedTask(null)}
              className="text-[#9CA3AF] hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <Card>
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-sm font-semibold text-white">
              {editingId ? 'Edit Task' : 'Create Task'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Title"
                required
                placeholder="e.g., Finish client proposal"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#9CA3AF]">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="h-11 w-full rounded-xl px-3.5 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#9CA3AF]">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="h-11 w-full rounded-xl px-3.5 text-sm capitalize"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#9CA3AF]">Recurrence</label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                  className="h-11 w-full rounded-xl px-3.5 text-sm"
                >
                  <option value="none">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <Input
                label="Due Date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
              <Input
                label="Due Time (Optional)"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </div>
            <Input
              label="Description (Optional)"
              placeholder="Notes or details"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs text-[#9CA3AF] cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="rounded border-[#374151]"
              />
              Enable task reminder
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Task' : 'Add Task'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Goal-based AI Suggestions */}
      {suggestions.length > 0 && (
        <Card className="space-y-2.5 border-[#38BDF8]/20">
          <div className="flex items-center gap-2 text-xs font-medium text-[#38BDF8]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Suggested for your goals</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.slice(0, 3).map((s) => (
              <button
                key={s.title}
                type="button"
                onClick={() => addSuggestedTask(s)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-1.5 text-xs text-[#D1D5DB] hover:border-[#22C55E]/50 hover:text-white transition-colors"
              >
                <Plus className="h-3 w-3 text-[#22C55E]" />
                {s.title}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* View Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ['today', "Today's"],
            ['upcoming', 'Upcoming'],
            ['pending', 'Pending'],
            ['completed', 'Completed'],
          ] as [TaskView, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            className={cn(
              'rounded-xl px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap',
              view === key
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937] hover:text-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {loading ? (
          <Card className="text-sm text-[#9CA3AF]">Loading tasks...</Card>
        ) : filteredTasks.length === 0 ? (
          <Card className="text-center py-8 space-y-2">
            <p className="text-sm text-[#9CA3AF]">No tasks in this view.</p>
            <Button size="sm" variant="outline" onClick={() => setShowForm(true)}>
              Create your first task
            </Button>
          </Card>
        ) : (
          filteredTasks.map((task) => {
            const isOverdue = !task.is_completed && task.due_date < today;
            return (
              <Card
                key={task.id}
                className={cn(
                  'p-4 flex items-start justify-between gap-3',
                  isOverdue && 'border-[#EF4444]/40'
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleComplete(task)}
                    className="mt-0.5 text-[#9CA3AF] hover:text-[#22C55E] shrink-0"
                    aria-label={task.is_completed ? 'Mark pending' : 'Mark completed'}
                  >
                    {task.is_completed ? (
                      <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 space-y-1">
                    <p
                      className={cn(
                        'text-sm font-medium',
                        task.is_completed ? 'line-through text-[#6B7280]' : 'text-white'
                      )}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-[#9CA3AF]">{task.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9CA3AF]">
                      <span className="rounded-md bg-[#1F2937] px-2 py-0.5 text-[#D1D5DB]">
                        {task.category}
                      </span>
                      <span
                        className={cn(
                          'rounded-md px-2 py-0.5 capitalize',
                          task.priority === 'high'
                            ? 'bg-[#EF4444]/15 text-[#F87171]'
                            : task.priority === 'medium'
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                              : 'bg-[#1F2937] text-[#9CA3AF]'
                        )}
                      >
                        {task.priority}
                      </span>
                      <span>
                        {task.due_date}
                        {task.due_time ? ` · ${task.due_time.slice(0, 5)}` : ''}
                      </span>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[#F87171]">
                          <AlertTriangle className="h-3 w-3" /> Overdue
                        </span>
                      )}
                      {task.recurrence !== 'none' && (
                        <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                          <Repeat className="h-3 w-3" /> {task.recurrence}
                        </span>
                      )}
                      {task.reminder_enabled && <Bell className="h-3 w-3 text-[#22C55E]" />}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {confirmDeleteId === task.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(task)}
                        className="rounded-lg bg-[#EF4444]/20 px-2.5 py-1 text-[11px] font-semibold text-[#F87171] hover:bg-[#EF4444]/30"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg px-2 py-1 text-[11px] text-[#9CA3AF] hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleEdit(task)}
                        className="p-2 text-[#9CA3AF] hover:text-white rounded-lg hover:bg-[#1F2937]"
                        aria-label="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(task.id)}
                        className="p-2 text-[#9CA3AF] hover:text-[#F87171] rounded-lg hover:bg-[#1F2937]"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
