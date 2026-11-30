import AwardPage from './award-page';
import messages from '@/messages/en';
import type { AwardPageData } from '@/shared/types/award';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  searchParams: new URLSearchParams('page=3&keep=1'),
  bindAward: vi.fn(),
  supplementAwardRealname: vi.fn(),
  searchAwardSchools: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
  usePathname: () => '/home/award',
  useSearchParams: () => mocks.searchParams,
}));

vi.mock('@/api/client/method', () => ({
  default: {
    Award: {
      bindAward: mocks.bindAward,
      supplementAwardRealname: mocks.supplementAwardRealname,
      searchAwardSchools: mocks.searchAwardSchools,
    },
  },
}));

vi.mock('sonner', () => ({
  toast: { success: mocks.success, error: mocks.error },
}));

const record = {
  _id: 'record-1',
  oierId: 1,
  contestName: 'NOI 2025',
  contestType: 'NOI',
  year: 2025,
  award: 'Gold',
  score: 500,
  rank: 1,
  school: 'Example High School',
  province: 'Hunan',
  grade: 'Senior 2',
};

const data: AwardPageData = {
  page_name: 'home_award',
  verified: true,
  canSupplementRealname: false,
  needsRealname: false,
  bound: null,
  records: [],
  oiers: [
    {
      _id: 1,
      name: 'Alice Zhang',
      ccfLevel: 8,
      ccfScore: 420,
      schools: ['Example High School'],
      latestSchool: 'Example High School',
      recordCount: 1,
    },
  ],
  previews: { 1: [record] },
  page: 1,
  numPages: 1,
  count: 1,
  filterName: 'Alice Zhang',
  filterSchool: 'Example High School',
  showingOthers: false,
  realName: 'Alice Zhang',
  school: 'Example High School',
};

function renderPage(overrides: Partial<AwardPageData> = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <AwardPage data={{ ...data, ...overrides }} />
    </NextIntlClientProvider>
  );
}

describe('AwardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.searchParams = new URLSearchParams('page=3&keep=1');
    mocks.bindAward.mockReturnValue({
      send: vi.fn().mockResolvedValue({ url: '/home/award' }),
    });
    mocks.searchAwardSchools.mockReturnValue({
      send: vi.fn().mockResolvedValue({ schools: [] }),
    });
  });

  it('searches by name and resets pagination while keeping other filters', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByLabelText('Name')).toHaveValue('Alice Zhang');
    expect(screen.getByLabelText('School')).toHaveValue('Example High School');
    expect(
      screen.queryByText('Real-name information for award certification')
    ).not.toBeInTheDocument();
    await user.tab();
    expect(screen.getByLabelText('School')).toHaveFocus();

    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Bob Li');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledOnce());
    const url = new URL(mocks.push.mock.calls[0][0], 'https://example.test');
    expect(url.pathname).toBe('/home/award');
    expect(url.searchParams.get('name')).toBe('Bob Li');
    expect(url.searchParams.get('school')).toBe('Example High School');
    expect(url.searchParams.get('keep')).toBe('1');
    expect(url.searchParams.has('page')).toBe(false);
  });

  it('binds a matching contestant and refreshes the page', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Bind awards' }));

    await waitFor(() => expect(mocks.bindAward).toHaveBeenCalledWith(1));
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  });

  it('guides a super administrator from school to name before searching', async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue({ url: '/home/award' });
    mocks.supplementAwardRealname.mockReturnValue({ send });
    mocks.searchAwardSchools.mockReturnValue({
      send: vi.fn().mockResolvedValue({ schools: [{ name: 'First School' }] }),
    });
    renderPage({
      realName: '',
      school: '',
      filterName: '',
      filterSchool: '',
      needsRealname: true,
      canSupplementRealname: true,
      oiers: [],
      previews: {},
      count: 0,
    });

    expect(
      screen.getByText('Real-name information for award certification')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Add your real-name information')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Search' })
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Legal name')).not.toBeInTheDocument();
    expect(screen.getByText('Step 1 of 2')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Continue to name' }));
    expect(
      await screen.findByText('School name must be at least 2 characters')
    ).toBeVisible();
    await user.type(screen.getByLabelText('School'), 'First');
    await user.click(
      await screen.findByRole('option', { name: 'First School' })
    );
    await user.click(screen.getByRole('button', { name: 'Continue to name' }));

    expect(screen.getByText('Step 2 of 2')).toBeVisible();
    expect(screen.getByText('First School')).toBeVisible();
    expect(screen.getByLabelText('Legal name')).toHaveFocus();
    await user.type(screen.getByLabelText('Legal name'), 'Alice Zhang');
    await user.click(screen.getByRole('button', { name: 'Change school' }));
    expect(screen.getByLabelText('School')).toHaveFocus();
    await user.clear(screen.getByLabelText('School'));
    await user.type(screen.getByLabelText('School'), 'Example High School');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Continue to name' }));
    expect(screen.getByLabelText('Legal name')).toHaveValue('Alice Zhang');
    await user.click(screen.getByRole('button', { name: 'Save information' }));

    await waitFor(() =>
      expect(mocks.supplementAwardRealname).toHaveBeenCalledWith(
        'Alice Zhang',
        'Example High School'
      )
    );
    expect(send).toHaveBeenCalledOnce();
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  });

  it('shows a backend save failure and keeps the identity form open', async () => {
    const user = userEvent.setup();
    mocks.supplementAwardRealname.mockReturnValue({
      send: vi.fn().mockResolvedValue({
        error: {
          message: 'School {0} is invalid.',
          params: ['Example High School'],
        },
      }),
    });
    renderPage({ canSupplementRealname: true });

    await user.click(screen.getByRole('button', { name: 'Continue to name' }));
    await user.click(screen.getByRole('button', { name: 'Save information' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'School Example High School is invalid.'
    );
    expect(screen.getByLabelText('Legal name')).toHaveValue('Alice Zhang');
    expect(mocks.success).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it('points unverified users to real-name verification', () => {
    renderPage({ verified: false, canSupplementRealname: false });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Award certification requires approved real-name verification.'
    );
    expect(
      screen.getByRole('link', { name: 'Real-name verification' })
    ).toHaveAttribute('href', '/home/realname');
  });
});
