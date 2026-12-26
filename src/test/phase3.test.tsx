import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { FinancePage } from '@/pages/FinancePage';
import { RoutinePage } from '@/pages/RoutinePage';

describe('Phase 3: Finance & Routine', () => {
  it('renders FinancePage with INR currency and Expense/Income/Budget tabs', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <FinancePage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('Finance Management (₹)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'expense' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'income' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'budget' })).toBeInTheDocument();
  });

  it('renders RoutinePage with Daily Routine and AI Diet Planner tabs', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <RoutinePage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('Daily Routine')).toBeInTheDocument();
    expect(screen.getByText('AI Diet Planner')).toBeInTheDocument();
  });
});
