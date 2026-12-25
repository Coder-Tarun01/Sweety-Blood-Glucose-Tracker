import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Layout } from '../components/Layout';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      name: 'Maya Demo',
      email: 'demo@sweety.local',
      createdAt: '2026-10-01T00:00:00.000Z',
    },
    timezone: 'UTC',
    today: '2026-12-25',
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    refreshSession: vi.fn(),
  }),
}));

describe('Layout sidebar toggle', () => {
  it('collapses and re-expands the desktop sidebar while keeping nav links accessible', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Layout>
          <div>Page content</div>
        </Layout>
      </MemoryRouter>
    );

    const closeBtn = screen.getByRole('button', { name: 'Close sidebar' });
    expect(closeBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('demo@sweety.local')).toBeInTheDocument();

    await user.click(closeBtn);

    const openBtn = screen.getByRole('button', { name: 'Open sidebar' });
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('demo@sweety.local')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Readings' })).toBeInTheDocument();

    await user.click(openBtn);
    expect(
      screen.getByRole('button', { name: 'Close sidebar' })
    ).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('demo@sweety.local')).toBeInTheDocument();
  });

  it('opens mobile navigation menu fixed beneath the sticky header', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Layout>
          <div>Page content</div>
        </Layout>
      </MemoryRouter>
    );

    const menuBtn = screen.getByRole('button', { name: 'Open menu' });
    await user.click(menuBtn);

    const mobileNav = screen.getByRole('navigation', {
      name: 'Mobile navigation',
    });
    expect(mobileNav).toBeInTheDocument();
    expect(mobileNav.parentElement).toHaveClass('fixed', 'top-16');

    await user.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(
      screen.queryByRole('navigation', { name: 'Mobile navigation' })
    ).not.toBeInTheDocument();
  });
});
