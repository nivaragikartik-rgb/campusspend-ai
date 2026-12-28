# CampusSpend AI — Student Expense Tracker

An AI-powered student expense tracker built with **React**, **TypeScript**, **Tailwind CSS**, and **Recharts**.

## Features

- **Smart Auto-Categorization**: Predicts category and payment method in real time as you type (e.g., `"Metro card recharge"` → Travel, `"Canteen dosa"` → Food). Learns from your manual overrides and stores keyword memory in `localStorage`.
- **Voice Expense Entry**: Microphone button using the Web Speech API (`en-IN`) to log expenses by voice (e.g., `"Spent 120 on lunch via UPI"`), with quick clickable sample commands.
- **Split Bills Tracker**: Track shared hostel/roommate expenses, compute net balances, simplify debts (**Who Owes Whom**), and settle up in one click.
- **Spending Insights & Weekly Budgets**: Automated alerts and student-friendly tips when weekly spending exceeds your 3-week category average, plus editable weekly budgets.
- **Charts, Sample Data, Persistence & CSV Export**: Interactive 4-week area chart, category donut chart, weekly vs. average bar chart, realistic sample data, full `localStorage` persistence, and one-click CSV export.

## Getting Started

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```
