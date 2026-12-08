import React, { useState, useEffect } from 'react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { AdminLayout, AdminTab } from './AdminLayout';
import { AdminLoginView } from './AdminLoginView';
import { AdminDashboardView } from './AdminDashboardView';
import { AdminResultsView } from './AdminResultsView';
import { AdminRegistrationsView } from './AdminRegistrationsView';
import { AdminMailboxView } from './AdminMailboxView';
import { AdminPopupsView } from './AdminPopupsView';
import { AdminSettingsView } from './AdminSettingsView';
import { AdminAuditView } from './AdminAuditView';
import { AdminEmailOutboxView } from './AdminEmailOutboxView';

interface AdminRootProps {
  onNavigateHome: () => void;
  initialSubTab?: AdminTab;
}

export const AdminRoot: React.FC<AdminRootProps> = ({
  onNavigateHome,
  initialSubTab = 'DASHBOARD',
}) => {
  const { isAuthenticated, role } = useAdminStore();
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.includes('/admin/results')) return 'RESULTS';
      if (p.includes('/admin/registrations')) return 'REGISTRATIONS';
      if (p.includes('/admin/mailbox')) return 'MAILBOX';
      if (p.includes('/admin/popups')) return 'POPUPS';
      if (p.includes('/admin/settings')) return 'SETTINGS';
      if (p.includes('/admin/audit')) return 'AUDIT';
      if (p.includes('/admin/outbox')) return 'OUTBOX';
      if (p.includes('/admin/dashboard')) return 'DASHBOARD';
    }
    return initialSubTab;
  });

  // Keep browser URL pathname synced for easy direct bookmarking & testing
  useEffect(() => {
    if (!isAuthenticated) return;
    if (typeof window !== 'undefined') {
      const subPath = activeTab.toLowerCase();
      const targetUrl = `/admin/${subPath}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState(null, '', targetUrl);
      }
    }
  }, [activeTab, isAuthenticated]);

  // If user is MATCH_ADMIN and tries to access super-admin only tab, safely fallback to RESULTS
  useEffect(() => {
    if (isAuthenticated && role === 'MATCH_ADMIN') {
      if (
        activeTab === 'REGISTRATIONS' ||
        activeTab === 'POPUPS' ||
        activeTab === 'SETTINGS' ||
        activeTab === 'AUDIT' ||
        activeTab === 'OUTBOX'
      ) {
        setActiveTab('RESULTS');
      }
    }
  }, [role, activeTab, isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <AdminLoginView
        onLoginSuccess={() => {
          setActiveTab('DASHBOARD');
        }}
        onNavigateHome={onNavigateHome}
      />
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'DASHBOARD':
        return <AdminDashboardView onNavigateTab={(tab) => setActiveTab(tab)} />;
      case 'RESULTS':
        return <AdminResultsView />;
      case 'REGISTRATIONS':
        return <AdminRegistrationsView />;
      case 'MAILBOX':
        return <AdminMailboxView />;
      case 'POPUPS':
        return <AdminPopupsView />;
      case 'SETTINGS':
        return <AdminSettingsView />;
      case 'AUDIT':
        return <AdminAuditView />;
      case 'OUTBOX':
        return <AdminEmailOutboxView />;
      default:
        return <AdminDashboardView onNavigateTab={(tab) => setActiveTab(tab)} />;
    }
  };

  return (
    <AdminLayout
      currentTab={activeTab}
      onSelectTab={(tab) => setActiveTab(tab)}
      onNavigateHome={onNavigateHome}
    >
      {renderTabContent()}
    </AdminLayout>
  );
};
