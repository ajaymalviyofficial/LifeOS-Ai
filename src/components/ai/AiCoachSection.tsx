import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Send, Trash2, Brain } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface MemoryItem {
  id: string;
  memory_key: string;
  memory_value: string;
}

const QUICK_PROMPTS = [
  'What should I eat today?',
  'How much protein do I need?',
  'What tasks are pending today?',
  'How much money did I spend?',
  'How much water remains?',
  'Why is my Life Score low?',
];

export function AiCoachSection() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showMemory, setShowMemory] = useState(false);

  const loadChat = useCallback(async () => {
    if (!user) return;
    const [msgRes, memRes] = await Promise.all([
      supabase
        .from('ai_conversations')
        .select('id,role,content,created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(50),
      supabase
        .from('ai_memory')
        .select('id,memory_key,memory_value')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false }),
    ]);

    if (msgRes.data) setMessages(msgRes.data as ChatMessage[]);
    if (memRes.data) setMemories(memRes.data as MemoryItem[]);
  }, [user]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  const sendMessage = async (text: string) => {
    if (!user || !text.trim() || sending) return;
    const clean = text.trim();
    setInput('');
    setSending(true);

    await supabase.from('ai_conversations').insert({
      user_id: user.id,
      role: 'user',
      content: clean,
    });

    const { data, error } = await supabase.functions.invoke('ai-coach', {
      body: { message: clean },
    });

    const replyText =
      !error && data?.reply
        ? String(data.reply)
        : 'AI Coach Edge Function (ai-coach) is not deployed with GEMINI_API_KEY yet. Once configured in Supabase Secrets, I will answer using all your live LIFEOS AI data.';

    await supabase.from('ai_conversations').insert({
      user_id: user.id,
      role: 'assistant',
      content: replyText,
    });

    if (data?.memoryToSave?.key && data?.memoryToSave?.value) {
      await supabase.from('ai_memory').upsert(
        {
          user_id: user.id,
          memory_key: String(data.memoryToSave.key),
          memory_value: String(data.memoryToSave.value),
        },
        { onConflict: 'user_id,memory_key' }
      );
    }

    setSending(false);
    loadChat();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="space-y-4">
      <Card className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30">
            <Bot className="h-5 w-5 text-[#22C55E]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">AI Coach</h2>
            <p className="text-xs text-[#9CA3AF]">Answers from your real stored data</p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowMemory((v) => !v)}>
          <Brain className="h-3.5 w-3.5 text-[#38BDF8]" />
          Memory ({memories.length})
        </Button>
      </Card>

      {showMemory && (
        <Card className="space-y-2.5 border-[#38BDF8]/30">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            Saved AI Memory
          </h3>
          {memories.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No preferences saved yet.</p>
          ) : (
            <div className="space-y-1.5">
              {memories.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-white">{m.memory_key}:</span>{' '}
                    <span className="text-[#9CA3AF]">{m.memory_value}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('ai_memory').delete().eq('id', m.id);
                      loadChat();
                    }}
                    className="text-[#9CA3AF] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="rounded-xl border border-[#1F2937] bg-[#111827] px-3 py-1.5 text-xs text-[#D1D5DB] hover:border-[#22C55E]/50 hover:text-white transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Feed */}
      <Card className="space-y-3 min-h-[300px] max-h-[420px] overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-center text-sm text-[#9CA3AF]">
            Ask your AI Coach anything about your tasks, nutrition, water, sleep, or finances.
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#22C55E] text-[#052E16] font-medium'
                    : 'bg-[#0B111E] border border-[#1F2937] text-[#E5E7EB]'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))
        )}
      </Card>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask AI Coach..."
          className="h-11 flex-1 rounded-xl px-4 text-sm"
        />
        <Button type="submit" disabled={sending || !input.trim()}>
          <Send className="h-4 w-4" />
          {sending ? 'Sending...' : 'Send'}
        </Button>
      </form>
    </div>
  );
}
