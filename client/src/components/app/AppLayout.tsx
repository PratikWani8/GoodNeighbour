import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  HandHelping,
  Users,
  Map as MapIcon,
  Package,
  Calendar,
  Bot,
  MessageSquare,
  Bell,
  BarChart3,
  ShieldAlert,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Search,
  Check,
} from 'lucide-react';
import { Logo } from '../Logo';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';

interface NotificationItem {
  _id: string;
  title: string;
  body: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/app/dashboard', icon: LayoutDashboard },
  { label: 'Help Requests', to: '/app/requests', icon: HandHelping },
  { label: 'Find Volunteers', to: '/app/volunteers', icon: Users },
  { label: 'Neighborhood Map', to: '/app/map', icon: MapIcon },
  { label: 'Resource Sharing', to: '/app/resources', icon: Package },
  { label: 'Community Events', to: '/app/events', icon: Calendar },
  { label: 'AI Assistant', to: '/app/assistant', icon: Bot },
  { label: 'Messages', to: '/app/messages', icon: MessageSquare },
  { label: 'Notifications', to: '/app/notifications', icon: Bell },
  { label: 'Impact Dashboard', to: '/app/impact', icon: BarChart3 },
  { label: 'Trust & Safety', to: '/app/safety', icon: ShieldAlert },
  { label: 'Settings', to: '/app/settings', icon: Settings },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const res = await api.get<{ notifications: NotificationItem[]; unreadCount: number }>(
        '/notifications'
      );
      setNotifications(res.data.notifications.slice(0, 6));
      setUnreadCount(res.data.unreadCount);
    } catch {
      // Non-fatal header fetch
    }
  };

  useEffect(() => {
    void loadNotifications();
    const socket = getSocket();
    if (!socket) return;

    const handleNewNotif = (notif: NotificationItem) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 6));
      setUnreadCount((c) => c + 1);
    };

    socket.on('notification:new', handleNewNotif);
    return () => {
      socket.off('notification:new', handleNewNotif);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  const currentNav =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) ||
    (location.pathname.startsWith('/app/admin')
      ? { label: 'Admin & Moderation', to: '/app/admin', icon: Shield }
      : { label: 'Dashboard', to: '/app/dashboard', icon: LayoutDashboard });

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/app/requests?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'GN')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#F0E5DE]">
      <div className="flex h-16 items-center justify-between px-4 border-b border-[#F0E5DE]">
        <Link to="/" className="truncate" aria-label="GoodNeighbour Public Home">
          {collapsed ? (
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-[#F0E5DE] shadow-xs overflow-hidden">
              <img
                src="/gn_logo.png"
                alt="GoodNeighbour"
                className="h-full w-full object-contain"
              />
            </span>
          ) : (
            <Logo size="sm" />
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#777777] hover:bg-[#FFF0E6] hover:text-[#FF671A] transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav aria-label="Application Sidebar" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#FF671A] text-white shadow-xs'
                    : 'text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.to === '/app/notifications' && unreadCount > 0 && (
                <span className="ml-auto rounded-full bg-[#171717] px-2 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}

        {user?.role === 'Admin/Moderator' && (
          <NavLink
            to="/app/admin"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#171717] text-white'
                  : 'text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A]'
              }`
            }
          >
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">Admin Panel</span>}
          </NavLink>
        )}
      </nav>

      {/* User profile & logout footer */}
      <div className="border-t border-[#F0E5DE] p-3 space-y-2">
        <div className="flex items-center gap-2.5 rounded-xl bg-[#FFF9F5] p-2.5">
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.name}
              className="h-9 w-9 rounded-xl object-cover shrink-0"
            />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-[#FF671A] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#171717] truncate">{user?.name}</p>
              <p className="text-[11px] text-[#777777] truncate">{user?.role}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#F0E5DE] px-3 py-2 text-xs font-semibold text-[#252525] hover:border-[#DC4C4C]/40 hover:bg-red-50 hover:text-[#DC4C4C] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFF9F5] text-[#252525]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#171717]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-3.5 z-20 rounded-lg p-1.5 text-[#777777] hover:bg-[#FFF0E6]"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#F0E5DE] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar navigation"
              className="lg:hidden rounded-xl p-2 text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#777777]">
                <Link to="/app/dashboard" className="hover:text-[#FF671A]">
                  GoodNeighbour
                </Link>
                <span>/</span>
                <span className="truncate">{currentNav.label}</span>
              </div>
              <h1 className="font-display text-lg font-bold text-[#171717] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Search */}
            <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative">
              <Search className="w-4 h-4 text-[#777777] absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search requests..."
                className="w-52 lg:w-64 rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] pl-9 pr-3 py-1.5 text-sm text-[#171717] placeholder:text-[#777777] focus:border-[#FF671A] focus:bg-white focus:outline-none"
              />
            </form>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Toggle notifications"
                className="relative rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] p-2 text-[#252525] hover:border-[#FF671A]/40 hover:text-[#FF671A] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF671A] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#F0E5DE] bg-white shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#F0E5DE]">
                    <span className="text-xs font-bold text-[#171717]">Recent Notifications</span>
                    <Link
                      to="/app/notifications"
                      className="text-xs font-semibold text-[#FF671A] hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#777777]">
                      No notifications yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`rounded-xl p-2.5 text-xs ${
                            n.read ? 'bg-[#FFF9F5]/60' : 'bg-[#FFF0E6]/60 border border-[#FF671A]/20'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-[#171717]">{n.title}</p>
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => handleMarkRead(n._id)}
                                title="Mark as read"
                                className="text-[#FF671A] hover:text-[#E9560D] cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-[#777777] mt-0.5 line-clamp-2">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                aria-label="User menu"
                className="flex items-center gap-2 rounded-xl border border-[#F0E5DE] bg-[#FFF9F5] p-1 pr-2.5 hover:border-[#FF671A]/40 transition-colors cursor-pointer"
              >
                <span className="h-7 w-7 rounded-lg bg-[#FF671A] text-white font-display font-bold text-xs flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#252525] max-w-[100px] truncate">
                  {user?.name}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#F0E5DE] bg-white shadow-xl p-2 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-[#F0E5DE] mb-1">
                    <p className="font-bold text-[#171717] truncate">{user?.name}</p>
                    <p className="text-[#777777] truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/app/settings"
                    className="block rounded-xl px-3 py-2 font-medium text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A]"
                  >
                    Profile &amp; Settings
                  </Link>
                  <Link
                    to="/"
                    className="block rounded-xl px-3 py-2 font-medium text-[#252525] hover:bg-[#FFF0E6] hover:text-[#FF671A]"
                  >
                    Public Home
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left rounded-xl px-3 py-2 font-medium text-[#DC4C4C] hover:bg-red-50 cursor-pointer"
                  >
                    Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
