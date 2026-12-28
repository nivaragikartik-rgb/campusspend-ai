import { ExpenseCategory, LearnedKeywords, PaymentMethod } from '../types';
import { detectPaymentMethod, predictCategory } from './categorizer';

export interface ParsedVoiceExpense {
  rawText: string;
  amount: number | null;
  note: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  confidence: number;
}

export function parseVoiceExpense(
  transcript: string,
  learned: LearnedKeywords = {}
): ParsedVoiceExpense {
  const rawText = transcript.trim();
  const normalized = rawText.replace(/,/g, '');

  // Extract amount: supports "120", "₹120", "rs 120", "120.50", "120 rupees", "bucks"
  const amountPatterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)/i,
    /(\d+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr|bucks?)/i,
    /(?:spent|paid|bought|cost|for)\s+(\d+(?:\.\d{1,2})?)/i,
    /(\d+(?:\.\d{1,2})?)/,
  ];

  let amount: number | null = null;
  for (const regex of amountPatterns) {
    const match = normalized.match(regex);
    if (match && match[1]) {
      const val = parseFloat(match[1]);
      if (!Number.isNaN(val) && val > 0 && val < 1000000) {
        amount = Math.round(val * 100) / 100;
        break;
      }
    }
  }

  // Detect payment method
  const paymentMethod: PaymentMethod = detectPaymentMethod(rawText) ?? 'UPI';

  // Clean up description/note
  let note = rawText
    .replace(/^(i\s+)?(just\s+)?(spent|paid|bought|got|ordered|sent|used)\s+/i, '')
    .replace(/(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?/gi, '')
    .replace(/\b\d+(?:\.\d{1,2})?\s*(?:rupees?|rs\.?|inr|bucks?)\b/gi, '')
    .replace(/\b(via|by|using|through|with)\s+(upi|gpay|google pay|phonepe|paytm|bhim|cash|card|debit card|credit card|net\s*banking|neft|bank transfer)\b/gi, '')
    .replace(/\b(on|for)\s+(?=[a-z])/i, '')
    .replace(/\b\d+(?:\.\d{1,2})?\b/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,.-]+|[\s,.-]+$/g, '')
    .trim();

  if (!note) {
    note = rawText;
  } else {
    note = note.charAt(0).toUpperCase() + note.slice(1);
  }

  const prediction = predictCategory(note, learned);

  return {
    rawText,
    amount,
    note,
    category: prediction.category,
    paymentMethod,
    confidence: prediction.confidence,
  };
}

export const SAMPLE_VOICE_COMMANDS = [
  'Spent 120 on lunch via UPI',
  'Paid 60 rupees for metro card recharge by UPI',
  'Bought canteen dosa and chai for 75 cash',
  'Spent 420 on lab manual printouts using card',
  'Paid 320 for movie ticket via GPay',
];
