import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useStaffNotifications } from '../contexts/StaffNotificationsContext.jsx';
import { formatNotificationTime, resolveNotificationDestination } from '../lib/staffNotifications.js';
import { StaffCardSection, StaffInfoPill, StaffMetricCard, StaffPageShell } from './staff/WorkspacePrimitives.jsx';

const AdminDashboard = () => {
  const { user } = useAuth();
  const {
    unreadCount,
    dashboardNotifications,
    loading: notificationsLoading,
    markNotificationAsRead,
  } = useStaffNotifications();
  const [stats, setStats] = useState({
    totalUsers: 0,
    pipelineValue: 0,
    newRequests: 0,
    activeFollowUps: 0,
    completedRequests: 0,
    lostOrCancelled: 0,
    overdueFollowUps: 0,
    waitingForDocuments: 0,
    unassignedOpenRequests: 0,
    totalPackageRequests: 0,
    totalFlightRequests: 0,
    totalConsultations: 0,
    totalServiceInquiries: 0,
    publishedMediaPosts: 0,
    activeNewsletterSubscribers: 0,
    conversionSummary: {
      wonCount: 0,
      lostCount: 0,
      conversionRate: 0,
    },
    teamWorkload: [],
    trends: [],
  });
  const [loading, setLoading] = useState(true);

  const role = String(user?.role || '').toLowerCase();
  const isAdmin = role === 'admin';

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('/admin/stats');
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const topMetrics = [
    {
      label: 'New Requests',
      value: loading ? '...' : stats.newRequests,
      hint: 'Fresh inquiries waiting for first touch.',
      tone: 'default',
    },
    {
      label: 'Overdue Follow-Up',
      value: loading ? '...' : stats.overdueFollowUps,
      hint: 'Open requests past follow-up threshold.',
      tone: 'danger',
    },
    {
      label: 'Waiting Documents',
      value: loading ? '...' : stats.waitingForDocuments,
      hint: 'Waiting on passport or visa paperwork.',
      tone: 'warm',
    },
    {
      label: 'Confirmed / Done',
      value: loading ? '...' : stats.completedRequests,
      hint: `${loading ? '...' : `${stats.conversionSummary?.conversionRate || 0}%`} won conversion rate.`,
      tone: 'accent',
    },
  ];

  const departments = [
    {
      label: 'Packages & Pilgrimage',
      count: loading ? '...' : stats.totalPackageRequests,
      to: '/admin/package-bookings',
      border: 'border-l-[#0B5D3B]',
      badgeTone: 'accent',
      note: 'Hajj, Umrah & tour bookings',
    },
    {
      label: 'Flights & Ticketing',
      count: loading ? '...' : stats.totalFlightRequests,
      to: '/admin/flight-bookings',
      border: 'border-l-[#0B5694]',
      badgeTone: 'info',
      note: 'Route quotes & airfare',
    },
    {
      label: 'Visas & Passports',
      count: loading ? '...' : stats.totalServiceInquiries,
      to: '/admin/service-inquiries',
      border: 'border-l-[#C49A3D]',
      badgeTone: 'warm',
      note: 'Visa, passport & advisory cases',
    },
    {
      label: 'Private Consultations',
      count: loading ? '...' : stats.totalConsultations,
      to: '/admin/consultations',
      border: 'border-l-[#081B26]',
      badgeTone: 'dark',
      note: '1-on-1 scheduled sessions',
    },
  ];

  return (
    <StaffPageShell
      eyebrow={isAdmin ? 'Admin Overview' : 'Manager Overview'}
      title={isAdmin ? 'Operations Dashboard' : 'Follow-Up Dashboard'}
      description="Live summary across packages, flights, visas, passports, and consultations."
      actions={
        <Link
          to="/admin/requests"
          className="inline-flex items-center rounded-full bg-[#081B26] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#0D2B3E]"
        >
          Open All Requests
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {topMetrics.map((metric) => (
          <StaffMetricCard
            key={metric.label}
            label={metric.label}
            value={metric.value}
            hint={metric.hint}
            tone={metric.tone}
          />
        ))}
      </div>

      <StaffCardSection
        title="Requests by Department"
        description="Jump straight into the desk you want to work on."
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {departments.map((dept) => (
            <Link
              key={dept.label}
              to={dept.to}
              className={`rounded-2xl border border-[#E4E8E5] border-l-4 ${dept.border} bg-[#F7F8F6] p-4 transition hover:bg-white hover:shadow-sm`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4A5A53]">
                  {dept.label}
                </span>
                <StaffInfoPill tone={dept.badgeTone}>{dept.count}</StaffInfoPill>
              </div>
              <p className="mt-2 text-xs text-[#6D7C75]">{dept.note}</p>
            </Link>
          ))}
        </div>
      </StaffCardSection>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <StaffCardSection
          title="Recent Alerts"
          description={`${notificationsLoading ? '...' : unreadCount} unread staff notifications.`}
          actions={
            <Link
              to="/admin/notifications"
              className="rounded-full border border-[#E4E8E5] px-4 py-1.5 text-xs font-semibold text-[#081B26] transition hover:border-[#081B26]"
            >
              View Inbox
            </Link>
          }
        >
          <div className="space-y-2.5">
            {dashboardNotifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E4E8E5] bg-[#F7F8F6] px-4 py-6 text-center text-sm text-[#4A5A53]">
                No recent alerts yet. New bookings and inquiries appear here automatically.
              </div>
            ) : (
              dashboardNotifications.slice(0, 5).map((notification) => (
                <div
                  key={notification.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                    notification.read ? 'border-[#E4E8E5] bg-[#F7F8F6]' : 'border-[#C49A3D] bg-[#fffaf0]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!notification.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#C49A3D]" />}
                      <p className="truncate text-sm font-semibold text-[#081B26]">
                        {notification.title || 'Staff notification'}
                      </p>
                      <span className="text-xs text-[#6D7C75]">{formatNotificationTime(notification.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#4A5A53]">{notification.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!notification.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationAsRead(notification.id)}
                        className="rounded-full border border-[#E4E8E5] bg-white px-3 py-1 text-[11px] font-semibold text-[#4A5A53] hover:text-[#081B26]"
                      >
                        Mark read
                      </button>
                    )}
                    <Link
                      to={resolveNotificationDestination(notification, role)}
                      onClick={() => {
                        if (!notification.read) markNotificationAsRead(notification.id);
                      }}
                      className="rounded-full bg-[#081B26] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0D2B3E]"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </StaffCardSection>

        <div className="space-y-6">
          <StaffCardSection title="Pipeline Summary" description="At-a-glance operational totals.">
            <dl className="divide-y divide-[#E4E8E5] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#4A5A53]">Estimated Open Request Value</dt>
                <dd className="font-semibold text-[#0B5D3B]">
                  {loading ? '...' : `$${(stats.pipelineValue || 0).toLocaleString()}`}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#4A5A53]">Active Follow-Ups</dt>
                <dd className="font-semibold text-[#081B26]">{loading ? '...' : stats.activeFollowUps}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#4A5A53]">Unassigned Open Requests</dt>
                <dd className="font-semibold text-[#9A7422]">{loading ? '...' : stats.unassignedOpenRequests}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#4A5A53]">Registered Customers</dt>
                <dd className="font-semibold text-[#081B26]">{loading ? '...' : stats.totalUsers}</dd>
              </div>
              {isAdmin && (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#4A5A53]">Active Newsletter Subscribers</dt>
                  <dd className="font-semibold text-[#081B26]">{loading ? '...' : stats.activeNewsletterSubscribers}</dd>
                </div>
              )}
            </dl>
          </StaffCardSection>

          {isAdmin && (
            <StaffCardSection title="Quick Shortcuts" description="Common management tasks.">
              <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
                <Link to="/admin/packages" className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-[#081B26] transition hover:border-[#081B26] hover:bg-white">
                  Manage Packages →
                </Link>
                <Link to="/admin/services" className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-[#081B26] transition hover:border-[#081B26] hover:bg-white">
                  Visas &amp; Services →
                </Link>
                <Link to="/admin/users" className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-[#081B26] transition hover:border-[#081B26] hover:bg-white">
                  Accounts &amp; Admin →
                </Link>
                <Link to="/admin/settings" className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-[#081B26] transition hover:border-[#081B26] hover:bg-white">
                  Site Settings →
                </Link>
              </div>
            </StaffCardSection>
          )}
        </div>
      </div>
    </StaffPageShell>
  );
};

export default AdminDashboard;
