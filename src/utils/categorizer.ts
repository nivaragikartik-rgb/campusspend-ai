import { ExpenseCategory, LearnedKeywords, PaymentMethod } from '../types';

const KEYWORD_RULES: Record<ExpenseCategory, string[]> = {
  Food: [
    'dosa', 'canteen', 'lunch', 'dinner', 'breakfast', 'coffee', 'tea', 'chai', 'snack',
    'snacks', 'pizza', 'burger', 'biryani', 'momos', 'maggi', 'swiggy', 'zomato', 'mess',
    'restaurant', 'cafe', 'juice', 'milk', 'bread', 'grocery', 'groceries', 'bakery',
    'samosa', 'idli', 'paratha', 'thali', 'noodles', 'sandwich', 'ice cream', 'cold drink',
    'dominos', 'mcdonalds', 'kfc', 'starbucks', 'blinkit', 'zepto', 'instamart', 'food',
    'meal', 'tiffin', 'chocolate', 'biscuit', 'pastry', 'pasta', 'shawarma', 'roll',
  ],
  Travel: [
    'metro', 'bus', 'auto', 'rickshaw', 'uber', 'ola', 'rapido', 'cab', 'taxi', 'train',
    'irctc', 'flight', 'petrol', 'diesel', 'fuel', 'parking', 'toll', 'recharge', 'card recharge',
    'metro card', 'pass', 'bus pass', 'shuttle', 'bike', 'scooty', 'travel', 'commute',
    'ticket', 'local train', 'subway', 'fare',
  ],
  'Hostel & Rent': [
    'hostel', 'rent', 'room', 'wifi', 'broadband', 'electricity', 'power bill', 'water',
    'laundry', 'dhobi', 'ironing', 'cleaning', 'broom', 'bucket', 'mattress', 'pillow',
    'bedsheet', 'gas', 'cylinder', 'maintenance', 'deposit', 'pg', 'flat', 'roommate',
  ],
  Academics: [
    'book', 'books', 'textbook', 'notebook', 'pen', 'pencil', 'stationery', 'print',
    'printout', 'xerox', 'photocopy', 'assignment', 'lab', 'record', 'exam', 'fee', 'fees',
    'tuition', 'course', 'udemy', 'coursera', 'workshop', 'seminar', 'project', 'journal',
    'library', 'calculator', 'notes', 'study', 'tuition', 'college', 'spiral binding',
  ],
  Entertainment: [
    'movie', 'cinema', 'pvr', 'inox', 'bookmyshow', 'concert', 'event', 'fest', 'party',
    'game', 'gaming', 'steam', 'playstation', 'bowling', 'pool', 'trip', 'outing', 'club',
    'music', 'festival', 'show', 'standup', 'comedy',
  ],
  Shopping: [
    'amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'shirt', 'tshirt', 't-shirt', 'jeans',
    'shoes', 'sneakers', 'clothes', 'bag', 'backpack', 'watch', 'earphones', 'headphones',
    'charger', 'cable', 'mouse', 'keyboard', 'bottle', 'umbrella', 'makeup', 'skincare',
    'perfume', 'gift', 'mall', 'decathlon', 'hoodie',
  ],
  Health: [
    'medicine', 'pharmacy', 'apollo', 'tablet', 'doctor', 'clinic', 'hospital', 'checkup',
    'gym', 'protein', 'whey', 'fitness', 'yoga', 'bandage', 'sanitizer', 'mask', 'drops',
    'vitamin', 'health', 'medical', 'dentist', 'specs', 'glasses',
  ],
  Subscriptions: [
    'netflix', 'spotify', 'prime', 'youtube', 'hotstar', 'disney', 'icloud', 'google one',
    'chatgpt', 'notion', 'canva', 'adobe', 'subscription', 'membership', 'plan', 'mobile recharge',
    'jio', 'airtel', 'vi', 'sim', 'data pack', 'prepaid',
  ],
  Other: [],
};

export interface PredictionResult {
  category: ExpenseCategory;
  confidence: number; // 0..100
  matchedKeyword: string | null;
  source: 'learned' | 'rules' | 'default';
}

export function predictCategory(
  note: string,
  learned: LearnedKeywords = {}
): PredictionResult {
  const cleaned = note.trim().toLowerCase();
  if (!cleaned) {
    return { category: 'Other', confidence: 0, matchedKeyword: null, source: 'default' };
  }

  // 1. Check user-learned overrides first (exact phrase or word match)
  const learnedKeys = Object.keys(learned).sort((a, b) => b.length - a.length);
  for (const key of learnedKeys) {
    if (key && cleaned.includes(key.toLowerCase())) {
      return {
        category: learned[key],
        confidence: 96,
        matchedKeyword: key,
        source: 'learned',
      };
    }
  }

  // 2. Score built-in rules (multi-word matches get higher weight)
  let bestCategory: ExpenseCategory = 'Other';
  let bestScore = 0;
  let bestKeyword: string | null = null;

  const categories = Object.keys(KEYWORD_RULES) as ExpenseCategory[];
  for (const category of categories) {
    let score = 0;
    let topKw: string | null = null;
    for (const kw of KEYWORD_RULES[category]) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (wordRegex.test(cleaned)) {
        const kwWeight = kw.includes(' ') ? 3 : 2;
        score += kwWeight;
        if (!topKw || kw.length > topKw.length) topKw = kw;
      } else if (cleaned.includes(kw) && kw.length >= 4) {
        score += 1;
        if (!topKw) topKw = kw;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
      bestKeyword = topKw;
    }
  }

  if (bestScore === 0) {
    return { category: 'Other', confidence: 20, matchedKeyword: null, source: 'default' };
  }

  const confidence = Math.min(95, 68 + bestScore * 11);
  return {
    category: bestCategory,
    confidence,
    matchedKeyword: bestKeyword,
    source: 'rules',
  };
}

export function detectPaymentMethod(text: string): PaymentMethod | null {
  const lower = text.toLowerCase();
  if (/\b(upi|gpay|google pay|phonepe|paytm|bhim|qr|scan)\b/.test(lower)) return 'UPI';
  if (/\b(cash|notes?|coin|pocket)\b/.test(lower)) return 'Cash';
  if (/\b(card|debit|credit|visa|mastercard|rupay|swipe)\b/.test(lower)) return 'Card';
  if (/\b(net\s*banking|neft|imps|bank transfer|online transfer)\b/.test(lower)) return 'NetBanking';
  return null;
}

export function extractLearnKeyword(note: string): string | null {
  const stopWords = new Set([
    'spent', 'paid', 'for', 'on', 'the', 'and', 'with', 'via', 'using', 'from', 'to',
    'in', 'at', 'of', 'my', 'a', 'an', 'rs', 'inr', 'rupees', 'bought', 'got', 'ordered',
  ]);
  const words = note
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w) && !/^\d+$/.test(w));

  if (words.length === 0) return null;
  if (words.length === 1) return words[0];
  return `${words[0]} ${words[1]}`;
}
