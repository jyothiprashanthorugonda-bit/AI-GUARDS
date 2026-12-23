import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { api, formatVerdictLabel, safeExternalHref } from '../lib/api';
import type { ChatAssessmentType, ChatVerifyMessage, VerificationReport } from '../types';

interface VerificationChatProps {
  report?: VerificationReport | null;
  compact?: boolean;
}

const REPORT_PROMPTS = [
  'Why did you give this verdict?',
  'Which metadata or visual clues stand out?',
  'Could this image be outdated or AI-generated?',
  'How can I verify this claim further?',
];

const GENERAL_PROMPTS = [
  'How can I spot an outdated flood photo online?',
  'Does missing EXIF metadata mean an image is fake?',
  'Is a photo without GPS data still verifiable?',
  'How do fact-checkers verify breaking news images?',
];

function getAssessmentDisplay(assessment?: ChatAssessmentType) {
  switch (assessment) {
    case 'TRUE':
      return {
        label: 'True',
        color: 'text-emerald-600 dark:text-emerald-400',
        Icon: CheckCircle2,
      };
    case 'MISLEADING':
      return {
        label: 'Misleading',
        color: 'text-amber-600 dark:text-amber-400',
        Icon: AlertTriangle,
      };
    case 'FALSE':
      return {
        label: 'False',
        color: 'text-rose-600 dark:text-rose-400',
        Icon: XCircle,
      };
    default:
      return {
        label: 'Context',
        color: 'text-sky-600 dark:text-sky-400',
        Icon: Info,
      };
  }
}

export function VerificationChat({ report = null, compact = false }: VerificationChatProps) {
  const [messages, setMessages] = useState<ChatVerifyMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([]);
    setError(null);
  }, [report?.verificationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: ChatVerifyMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const historyPayload = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await api.chatVerify({
        message: trimmed,
        history: historyPayload,
        reportId: report?.verificationId,
      });

      const assistantMsg: ChatVerifyMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        assessment: res.assessment,
        citations: res.citations,
        searchUsed: res.searchUsed,
        timestamp: res.timestamp,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get a verification reply.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const prompts = report ? REPORT_PROMPTS : GENERAL_PROMPTS;

  return (
    <section
      className={`glass-card-cool rounded-[22px] flex flex-col overflow-hidden ${
        compact ? 'min-h-[420px]' : 'min-h-[560px] h-[calc(100vh-11rem)] max-h-[780px]'
      }`}
    >
      {/* Chat Header */}
      <div className="px-6 py-4 border-b glass-hairline flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center text-sky-500 shrink-0">
            <MessageSquareText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
              AI Verification Chat
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {report
                ? `Connected to ${report.verificationId} · Current verdict: ${formatVerdictLabel(report.verdict)}`
                : 'Ask a factual question or paste a claim to verify'}
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/[0.06] cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-4">
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center text-center gap-5 py-6">
            <div className="max-w-md">
              <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {report ? 'Question this verification report' : 'Verify any claim or question'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {report
                  ? 'Ask follow-up questions about the verdict, EXIF metadata, OCR text, potential manipulation, or how to corroborate the source.'
                  : 'Enter a headline, social media caption, or verification question to evaluate whether it appears True, Misleading, or False.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-left px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.04] dark:bg-white/[0.05] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.09] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            const meta = !isUser ? getAssessmentDisplay(msg.assessment) : null;
            const MetaIcon = meta?.Icon;

            return (
              <div
                key={msg.id}
                className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
                      : 'bg-slate-900/[0.05] dark:bg-white/[0.06] text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {meta && MetaIcon && (
                    <div className={`mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold ${meta.color}`}>
                      <MetaIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{meta.label}</span>
                      {msg.searchUsed && (
                        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          · Web grounded
                        </span>
                      )}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t glass-hairline flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Retrieved sources
                      </span>
                      {msg.citations.slice(0, 4).map((c, idx) => {
                        const href = safeExternalHref(c.url);
                        if (!href) return null;
                        return (
                          <a
                            key={idx}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:underline truncate"
                          >
                            <span className="truncate">{c.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-sky-600 dark:text-sky-400 px-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Checking question against evidence...</span>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 px-1">
            {error}
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t glass-hairline flex items-center gap-2.5 bg-white/40 dark:bg-slate-950/30"
      >
        <input
          type="text"
          maxLength={1500}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            report
              ? 'Ask a follow-up question about this image or verdict...'
              : 'Type a claim or question to verify...'
          }
          className="flex-1 min-w-0 px-4 py-2.5 rounded-xl text-sm bg-white/85 dark:bg-slate-950/70 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Send verification question"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 transition-all cursor-pointer shrink-0 whitespace-nowrap"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">Verify</span>
        </button>
      </form>
    </section>
  );
}
