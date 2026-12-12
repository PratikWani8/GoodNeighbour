import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthPage } from '../pages/AuthPage';
import { ProtectedRoute } from '../components/app/ProtectedRoute';
import { HelpRequestsPage } from '../pages/app/HelpRequestsPage';
import { ResourcesPage } from '../pages/app/ResourcesPage';
import { EventsPage } from '../pages/app/EventsPage';

const mockLogin = vi.fn();
const mockRegister = vi.fn();

const mockUser = {
  id: 'user-1',
  name: 'Aarav Citizen',
  email: 'aarav@test.local',
  bio: '',
  profileImage: '',
  skills: ['Cooking'],
  interests: [],
  languages: ['English'],
  availability: { days: ['Saturday'], timeSlots: ['Morning'], categories: [], discoveryEnabled: true },
  serviceRadiusKm: 5,
  location: { type: 'Point' as const, coordinates: [72.8777, 19.076] as [number, number], areaName: 'Oakridge' },
  role: 'Citizen' as const,
  accountStatus: 'active' as const,
  verificationStatus: { emailVerified: false, phoneVerified: false, identityVerified: false },
  preferences: {
    publicProfile: true,
    shareApproximateLocation: true,
    consentContactSharing: false,
    emailNotifications: true,
    inAppNotifications: true,
    preferredLanguage: 'English',
  },
};

let currentAuthState: { user: typeof mockUser | null; loading: boolean } = {
  user: null,
  loading: false,
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: currentAuthState.user,
    loading: currentAuthState.loading,
    login: mockLogin,
    register: mockRegister,
    logout: vi.fn(),
    refreshUser: vi.fn(),
    setUser: vi.fn(),
  }),
}));

const mockApiGet = vi.fn();
const mockApiPost = vi.fn();
const mockApiDelete = vi.fn();

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return {
    ...actual,
    api: {
      get: (...args: unknown[]) => mockApiGet(...args),
      post: (...args: unknown[]) => mockApiPost(...args),
      patch: vi.fn().mockResolvedValue({ data: {} }),
      delete: (...args: unknown[]) => mockApiDelete(...args),
    },
  };
});

describe('GoodNeighbour Frontend Application Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentAuthState = { user: null, loading: false };
  });

  it('validates login form and submits credentials', async () => {
    mockLogin.mockResolvedValueOnce(mockUser);
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/app/dashboard" element={<div>Dashboard Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'aarav@test.local' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Log In to GoodNeighbour/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('aarav@test.local', 'Password123!');
    });
  });

  it('redirects unauthenticated users from ProtectedRoute to /login', () => {
    currentAuthState = { user: null, loading: false };
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <Routes>
          <Route
            path="/app/dashboard"
            element={
              <ProtectedRoute>
                <div>Secret Dashboard</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('renders HelpRequestsPage and displays AI volunteer matching scores', async () => {
    currentAuthState = { user: mockUser, loading: false };
    mockApiGet.mockImplementation((url: string) => {
      if (url === '/requests') {
        return Promise.resolve({
          data: {
            requests: [
              {
                id: 'req-1',
                _id: 'req-1',
                title: 'Grade 7 Math Help',
                description: 'Need help with algebra',
                category: 'Education and Tutoring',
                urgency: 'medium',
                preferredDate: '2026-12-12',
                preferredTime: 'Afternoon',
                serviceRadiusKm: 5,
                requiredSkills: ['Mathematics'],
                preferredLanguages: ['English'],
                status: 'Open',
                distanceKm: 0.4,
                location: { coordinates: [72.8777, 19.076], areaName: 'Oakridge' },
                createdBy: { _id: 'user-1', name: 'Aarav Citizen' },
              },
            ],
          },
        });
      }
      return Promise.resolve({
        data: {
          request: {
            id: 'req-1',
            _id: 'req-1',
            title: 'Grade 7 Math Help',
            description: 'Need help with algebra',
            category: 'Education and Tutoring',
            urgency: 'medium',
            preferredDate: '2026-12-12',
            preferredTime: 'Afternoon',
            serviceRadiusKm: 5,
            requiredSkills: ['Mathematics'],
            preferredLanguages: ['English'],
            status: 'Open',
            location: { coordinates: [72.8777, 19.076], areaName: 'Oakridge' },
            createdBy: { _id: 'user-1', name: 'Aarav Citizen' },
          },
          applications: [],
        },
      });
    });

    mockApiPost.mockResolvedValueOnce({
      data: {
        mode: 'ai-service',
        matches: [
          {
            volunteerId: 'vol-1',
            name: 'Priya Tutor',
            skills: ['Mathematics'],
            languages: ['English', 'Hindi'],
            areaName: 'Oakridge',
            distanceKm: 0.5,
            matchScore: 95,
            breakdown: { skillFit: 100, availabilityFit: 100, distanceFit: 90, languageFit: 100, preferenceFit: 80 },
            explanation: 'Recommended because this volunteer has matching skills.',
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <HelpRequestsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Grade 7 Math Help')).toBeInTheDocument();
    const matchBtn = await screen.findByRole('button', { name: /Run AI Matching/i });
    fireEvent.click(matchBtn);

    expect(await screen.findByText('Priya Tutor')).toBeInTheDocument();
    expect(screen.getByText('95/100')).toBeInTheDocument();
  });

  it('renders ResourcesPage and EventsPage with real API data and registration actions', async () => {
    currentAuthState = { user: mockUser, loading: false };
    mockApiGet.mockImplementation((url: string) => {
      if (url === '/resources') {
        return Promise.resolve({
          data: {
            resources: [
              {
                id: 'res-1',
                _id: 'res-1',
                title: 'Cordless Drill',
                description: '18V drill',
                category: 'Tools',
                exchangeType: 'lend',
                condition: 'good',
                availability: 'Weekends',
                status: 'Available',
                location: { areaName: 'Oakridge' },
                owner: { _id: 'user-2', name: 'Daniel' },
              },
            ],
          },
        });
      }
      if (url === '/resources/requests/mine') {
        return Promise.resolve({ data: { requests: [] } });
      }
      return Promise.resolve({
        data: {
          events: [
            {
              id: 'ev-1',
              _id: 'ev-1',
              title: 'Park Cleanup',
              description: 'Saturday park cleanup',
              category: 'Neighborhood Cleanup',
              date: '2026-12-20',
              startTime: '09:00',
              endTime: '11:00',
              capacity: 20,
              participantCount: 4,
              isRegistered: false,
              status: 'Upcoming',
              location: { areaName: 'Pocket Park' },
              organizer: { _id: 'user-2', name: 'Meera' },
            },
          ],
        },
      });
    });

    const { unmount } = render(
      <MemoryRouter>
        <ResourcesPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Cordless Drill')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Request Item/i })).toBeInTheDocument();
    unmount();

    mockApiPost.mockResolvedValueOnce({ data: { event: {} } });
    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Park Cleanup')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Register$/i }));
    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/events/ev-1/register');
    });
  });
});
