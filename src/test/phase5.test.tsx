import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { SubscriptionPage } from '@/pages/SubscriptionPage';

describe('Phase 5: Subscription Architecture', () => {
  it('renders FREE, POCKET (₹49/month), and PREMIUM (₹199/month) plans', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <SubscriptionPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('Subscription Plans')).toBeInTheDocument();
    expect(screen.getByText('₹0/month')).toBeInTheDocument();
    expect(screen.getByText('₹49/month')).toBeInTheDocument();
    expect(screen.getByText('₹199/month')).toBeInTheDocument();
  });
});
