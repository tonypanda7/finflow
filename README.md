# FinFlow

> AI-powered personal finance tracker with automatic bank SMS syncing, smart categorization, budgeting, and goal tracking.

## Overview

FinFlow is a privacy-focused personal finance application that automatically imports bank transaction SMS, extracts financial data using AI, and gives users a complete overview of their spending habits.

Instead of manually recording expenses, FinFlow automatically detects transactions, categorizes them, tracks budgets, and helps users achieve their financial goals through intelligent insights.

---

## Features

### 📲 Automatic SMS Sync
- Import bank transaction SMS directly from your device
- Duplicate detection
- Background synchronization

### 🤖 AI-Powered Transaction Analysis
- Intelligent transaction extraction
- Automatic expense categorization
- Merchant recognition
- Spending insights

### 💰 Expense & Income Tracking
- Track all transactions
- Search and filter history
- Monthly summaries
- Cash flow visualization

### 📊 Budget Management
- Create monthly budgets
- Monitor spending limits
- Budget utilization tracking
- Overspending alerts

### 🎯 Savings Goals
- Create financial goals
- Track contributions
- Monitor progress
- Goal completion milestones

### 📈 Analytics Dashboard
- Income vs expenses
- Category-wise spending
- Monthly trends
- Financial summaries

### 🔒 Secure Authentication
- JWT Authentication
- Secure user accounts
- Encrypted credentials

---

## Tech Stack

### Mobile
- React Native
- Expo
- TypeScript

### Backend
- Node.js
- Express.js
- TypeScript

### Database
- PostgreSQL
- Prisma ORM

### AI
- Ollama
- Local LLMs
- AI-powered transaction classification

### Real-Time
- Socket.IO

---

## Project Structure

```
finflow-mobile/
server/
prisma/
```

---

## Getting Started

### Clone the repository

```bash
git clone https://github.com/tonypanda7/finflow.git
```

### Install dependencies

```bash
npm install
```

### Configure Environment

Create a `.env` file.

```env
DATABASE_URL=
JWT_SECRET=
OLLAMA_URL=
```

### Run Backend

```bash
npm run dev
```

### Run Mobile App

```bash
cd finflow-mobile
npm install
npx expo start
```

---

## Roadmap

- Gmail transaction sync
- Bank account integration
- Recurring expense detection
- AI spending predictions
- Investment portfolio tracking
- Subscription management
- Receipt scanning
- Cross-device synchronization

---

## Why FinFlow?

- 📲 Automatic bank SMS import
- 🤖 AI-powered categorization
- 🔒 Privacy-first architecture
- ⚡ Real-time updates
- 📊 Beautiful financial analytics
- 🎯 Smart savings goal tracking
- 💸 Budget management
- 📱 Mobile-first experience

---

## Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push your branch
5. Open a Pull Request

---

## License

Licensed under the MIT License.
