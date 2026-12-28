import React from 'react';
import { CATEGORY_META, ExpenseCategory } from '../types';

interface CategoryBadgeProps {
  category: ExpenseCategory;
  size?: 'sm' | 'md';
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({ category, size = 'sm' }) => {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      <span aria-hidden="true" className="leading-none">
        {meta.emoji}
      </span>
      {category}
    </span>
  );
};
