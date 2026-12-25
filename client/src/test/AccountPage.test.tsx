import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountPage } from '../pages/AccountPage';

const logoutMock = vi.fn().mockResolvedValue(undefined);
const navigateMock = vi.fn();
const changePasswordMock = vi.fn().mockResolvedValue({
  message: 'Password updated successfully.',
});

vi.mock('../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      auth: {
        ...actual.api.auth,
        changePassword: (...args: unknown[]) => changePasswordMock(...args),
      },
    },
  };
});

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>(
    'react-router-dom'
  );
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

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
    logout: logoutMock,
    refreshSession: vi.fn(),
  }),
}));

describe('AccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user-friendly labels, readable timezone, and Secure Session without technical details', () => {
    render(
      <MemoryRouter>
        <AccountPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Email Address')).toBeInTheDocument();
    expect(screen.queryByText('Normalized Email')).not.toBeInTheDocument();

    expect(screen.getByText('Time Zone')).toBeInTheDocument();
    expect(screen.queryByText('Configured App Timezone')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Coordinated Universal Time \(UTC\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Today: Dec 25, 2026')).toBeInTheDocument();

    expect(screen.getByText('Session Security')).toBeInTheDocument();
    expect(screen.getByText('Secure Session')).toBeInTheDocument();
    expect(screen.queryByText(/HttpOnly/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/JWT/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/CSRF/i)).not.toBeInTheDocument();
  });

  it('calls logout and navigates to login when clicking Log out', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AccountPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith('/login');
  });

  it('validates change password fields and shows success after updating', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AccountPage />
      </MemoryRouter>
    );

    const currentInput = screen.getByLabelText('Current password');
    const newInput = screen.getByLabelText('New password');
    const confirmInput = screen.getByLabelText('Confirm new password');
    const submitBtn = screen.getByRole('button', { name: /update password/i });

    // Empty submission
    await user.click(submitBtn);
    expect(
      await screen.findByText('Please enter your current password.')
    ).toBeInTheDocument();
    expect(changePasswordMock).not.toHaveBeenCalled();

    // Mismatched confirmation
    await user.type(currentInput, 'OldPass123!');
    await user.type(newInput, 'NewPass123!');
    await user.type(confirmInput, 'OtherPass123!');
    await user.click(submitBtn);
    expect(
      await screen.findByText('New passwords do not match.')
    ).toBeInTheDocument();
    expect(changePasswordMock).not.toHaveBeenCalled();

    // Same as current password
    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(newInput, 'OldPass123!');
    await user.type(confirmInput, 'OldPass123!');
    await user.click(submitBtn);
    expect(
      await screen.findByText(
        'New password must be different from your current password.'
      )
    ).toBeInTheDocument();
    expect(changePasswordMock).not.toHaveBeenCalled();

    // Valid password update
    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(newInput, 'NewSecurePass123!');
    await user.type(confirmInput, 'NewSecurePass123!');
    await user.click(submitBtn);

    expect(changePasswordMock).toHaveBeenCalledWith({
      currentPassword: 'OldPass123!',
      newPassword: 'NewSecurePass123!',
      confirmPassword: 'NewSecurePass123!',
    });
    expect(
      await screen.findByText('Password updated successfully.')
    ).toBeInTheDocument();
    expect(currentInput).toHaveValue('');
    expect(newInput).toHaveValue('');
    expect(confirmInput).toHaveValue('');
  });
});
