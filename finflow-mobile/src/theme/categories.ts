export type CategoryKey =
  | 'FOOD' | 'TRANSPORT' | 'SHOPPING' | 'HEALTH' | 'UTILITIES'
  | 'ENTERTAINMENT' | 'SALARY' | 'INVESTMENT' | 'TRANSFER' | 'OTHER' | 'UNIDENTIFIED'

export const CATEGORY_META: Record<CategoryKey, { label: string; color: string }> = {
  FOOD:          { label: 'Food & Dining', color: '#e8384f' },
  TRANSPORT:     { label: 'Transport',     color: '#6366f1' },
  SHOPPING:      { label: 'Shopping',      color: '#f59e0b' },
  UTILITIES:     { label: 'Utilities',     color: '#06b6d4' },
  HEALTH:        { label: 'Health',        color: '#22c55e' },
  ENTERTAINMENT: { label: 'Entertainment', color: '#ec4899' },
  SALARY:        { label: 'Salary',        color: '#16a34a' },
  INVESTMENT:    { label: 'Investment',    color: '#8b5cf6' },
  TRANSFER:      { label: 'Transfer',      color: '#0ea5e9' },
  OTHER:         { label: 'Other',         color: '#7a7a8a' },
  UNIDENTIFIED:  { label: 'Unidentified',  color: '#9a9aa5' },
}

// Matches backend's `validCategories` filter (everything except UNIDENTIFIED)
export const REVIEW_CATEGORIES = (Object.keys(CATEGORY_META) as CategoryKey[]).filter(c => c !== 'UNIDENTIFIED')

export function categoryMeta(category?: string) {
  const key = (category?.toUpperCase() as CategoryKey) || 'UNIDENTIFIED'
  return CATEGORY_META[key] ?? CATEGORY_META.UNIDENTIFIED
}