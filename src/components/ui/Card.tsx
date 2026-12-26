import React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#1F2937] bg-[#111827] p-5 shadow-sm',
        className
      )}
      {...props}
    />
  );
}
