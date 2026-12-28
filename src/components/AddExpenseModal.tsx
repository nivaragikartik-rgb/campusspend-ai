import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  Expense,
  ExpenseCategory,
  LearnedKeywords,
  PAYMENT_METHODS,
  PaymentMethod,
} from '../types';
import {
  detectPaymentMethod,
  extractLearnKeyword,
  predictCategory,
} from '../utils/categorizer';
import { parseVoiceExpense, SAMPLE_VOICE_COMMANDS } from '../utils/voiceParser';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    expense: Omit<Expense, 'id' | 'createdAt'>,
    learnedEntry?: { keyword: string; category: ExpenseCategory }
  ) => void;
  learnedKeywords: LearnedKeywords;
  initialMode?: 'manual' | 'voice';
  editingExpense?: Expense | null;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  learnedKeywords,
  initialMode = 'manual',
  editingExpense = null,
}) => {
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [source, setSource] = useState<'manual' | 'voice'>('manual');
  const [error, setError] = useState('');

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceStatus, setVoiceStatus] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    if (!isOpen) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      setIsListening(false);
      return;
    }

    if (editingExpense) {
      setNote(editingExpense.note);
      setAmount(String(editingExpense.amount));
      setCategory(editingExpense.category);
      setCategoryManuallySet(true);
      setPaymentMethod(editingExpense.paymentMethod);
      setDate(editingExpense.date);
      setSource(editingExpense.source === 'voice' ? 'voice' : 'manual');
      setVoiceTranscript('');
      setVoiceStatus('');
      setError('');
    } else {
      setNote('');
      setAmount('');
      setCategory('Food');
      setCategoryManuallySet(false);
      setPaymentMethod('UPI');
      setDate(new Date().toISOString().slice(0, 10));
      setSource(initialMode === 'voice' ? 'voice' : 'manual');
      setVoiceTranscript('');
      setVoiceStatus('');
      setError('');
      if (initialMode === 'voice' && speechSupported) {
        setTimeout(() => startVoiceRecognition(), 180);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingExpense, initialMode]);

  const prediction = useMemo(
    () => predictCategory(note, learnedKeywords),
    [note, learnedKeywords]
  );

  // Auto-apply predicted category & payment method hint as user types
  useEffect(() => {
    if (editingExpense || !note.trim()) return;
    if (!categoryManuallySet && prediction.confidence >= 60) {
      setCategory(prediction.category);
    }
    const pm = detectPaymentMethod(note);
    if (pm) {
      setPaymentMethod(pm);
    }
  }, [note, prediction, categoryManuallySet, editingExpense]);

  const applyVoiceText = (transcript: string) => {
    setVoiceTranscript(transcript);
    const parsed = parseVoiceExpense(transcript, learnedKeywords);
    setNote(parsed.note);
    if (parsed.amount !== null) {
      setAmount(String(parsed.amount));
    }
    setCategory(parsed.category);
    setCategoryManuallySet(false);
    setPaymentMethod(parsed.paymentMethod);
    setSource('voice');
    setVoiceStatus(
      parsed.amount !== null
        ? `Detected ₹${parsed.amount} · ${parsed.category} · ${parsed.paymentMethod}`
        : `Captured note — please confirm amount`
    );
    setError('');
  };

  const startVoiceRecognition = () => {
    if (!speechSupported) {
      setVoiceStatus(
        'Web Speech API is not available in this browser. Try one of the quick voice examples below!'
      );
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        let finalText = '';
        for (let i = 0; i < event.results.length; i++) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalText += chunk;
          } else {
            interim += chunk;
          }
        }
        const combined = (finalText || interim).trim();
        setVoiceTranscript(combined);
        if (finalText.trim()) {
          applyVoiceText(finalText.trim());
        }
      };

      recognition.onerror = (event: { error: string }) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceStatus('Microphone permission denied. You can allow mic access or click an example below.');
        } else if (event.error === 'no-speech') {
          setVoiceStatus('No speech detected. Tap the mic and try again.');
        } else {
          setVoiceStatus(`Voice capture paused (${event.error}). Try an example command below.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setVoiceTranscript('');
      setVoiceStatus('Listening… Try saying "Spent 120 on lunch via UPI"');
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceStatus('Could not start microphone. Try an example command below.');
    }
  };

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!note.trim()) {
      setError('Please enter a short note describing the expense.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    let learnedEntry: { keyword: string; category: ExpenseCategory } | undefined;
    if (
      categoryManuallySet &&
      note.trim().length >= 3 &&
      category !== prediction.category
    ) {
      const kw = extractLearnKeyword(note);
      if (kw) {
        learnedEntry = { keyword: kw, category };
      }
    }

    onSave(
      {
        note: note.trim(),
        amount: Math.round(numericAmount * 100) / 100,
        category,
        paymentMethod,
        date,
        source: editingExpense?.source === 'split' ? 'split' : source,
      },
      learnedEntry
    );
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {editingExpense ? 'Edit Expense' : 'Add Expense'}
              </h2>
              <p className="text-xs text-slate-500">
                AI predicts category & payment method as you type
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {/* Voice Entry Bar */}
          {!editingExpense && (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/60 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                    <Wand2 className="h-3.5 w-3.5" />
                    Voice Expense Entry
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-600">
                    {voiceStatus ||
                      'Tap mic and say: "Spent 120 on lunch via UPI"'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={isListening ? stopVoiceRecognition : startVoiceRecognition}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-md transition ${
                    isListening
                      ? 'voice-pulse bg-red-500 hover:bg-red-600'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                  title={isListening ? 'Stop listening' : 'Start voice entry'}
                >
                  {isListening ? (
                    <MicOff className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </button>
              </div>

              {voiceTranscript && (
                <div className="mt-2.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold text-indigo-600">Heard:</span>{' '}
                  “{voiceTranscript}”
                </div>
              )}

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="self-center text-[10px] font-medium tracking-wide text-slate-400 uppercase">
                  Try:
                </span>
                {SAMPLE_VOICE_COMMANDS.slice(0, 3).map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => applyVoiceText(cmd)}
                    className="rounded-full border border-indigo-100 bg-white px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50"
                  >
                    “{cmd}”
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Note Input with Live AI Prediction */}
          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Expense Note</span>
              {note.trim().length > 1 && prediction.confidence >= 50 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                  <Sparkles className="h-3 w-3" />
                  AI: {CATEGORY_META[prediction.category].emoji} {prediction.category} (
                  {prediction.confidence}%)
                  {prediction.source === 'learned' && ' · learned'}
                </span>
              )}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => {
                const nextNote = e.target.value;
                setNote(nextNote);
                setError('');
                if (!editingExpense && nextNote.trim()) {
                  const pred = predictCategory(nextNote, learnedKeywords);
                  if (!categoryManuallySet && pred.confidence >= 60) {
                    setCategory(pred.category);
                  }
                  const pm = detectPaymentMethod(nextNote);
                  if (pm) {
                    setPaymentMethod(pm);
                  }
                }
              }}
              placeholder='e.g. "Metro card recharge", "Canteen dosa", "Lab printouts"'
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              autoFocus
            />
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Amount (₹)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError('');
                  }}
                  placeholder="120"
                  className="tabular-nums w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3.5 pl-8 text-sm font-semibold text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Category Picker */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Category</label>
              {categoryManuallySet && prediction.confidence >= 60 && prediction.category !== category && (
                <button
                  type="button"
                  onClick={() => {
                    setCategory(prediction.category);
                    setCategoryManuallySet(false);
                  }}
                  className="text-[11px] font-medium text-indigo-600 hover:underline"
                >
                  Use AI pick ({prediction.category})
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setCategoryManuallySet(true);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>{meta.emoji}</span>
                    {cat}
                  </button>
                );
              })}
            </div>
            {categoryManuallySet && note.trim().length >= 3 && category !== prediction.category && (
              <p className="mt-1.5 text-[11px] text-slate-500">
                Saving will teach the AI to categorize similar notes as{' '}
                <strong className="text-slate-700">{category}</strong>.
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Payment Method
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm;
                return (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pm}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
            >
              <Check className="h-4 w-4" />
              {editingExpense ? 'Save Changes' : 'Log Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
