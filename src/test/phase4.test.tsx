import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { AiPage } from '@/pages/AiPage';

describe('Phase 4: AI Coach & Reports', () => {
  it('renders AiPage with AI Coach and Reports tabs and quick prompts', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <AiPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('AI Coach & Reports')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reports' })).toBeInTheDocument();
    expect(screen.getByText('What should I eat today?')).toBeInTheDocument();
  });
});
