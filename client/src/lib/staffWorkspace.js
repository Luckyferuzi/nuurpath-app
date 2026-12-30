export const STAFF_WORKSPACE_SECTIONS = [
  {
    id: 'operations',
    label: 'Operations',
    items: [
      {
        to: '/admin',
        label: 'Overview',
        description: 'Live overview across all NuurPath desks.',
        roles: ['admin', 'manager'],
      },
      {
        to: '/admin/requests',
        label: 'Requests Queue',
        description: 'Packages, flights, visas, passports & consultations.',
        roles: ['admin', 'manager'],
        matchPaths: [
          '/admin/requests',
          '/admin/package-bookings',
          '/admin/flight-bookings',
          '/admin/service-inquiries',
          '/admin/consultations',
        ],
      },
      {
        to: '/admin/chat',
        label: 'Customer Chat',
        description: 'Live conversations and support history.',
        roles: ['admin', 'manager'],
      },
    ],
  },
  {
    id: 'content',
    label: 'Catalog & Publishing',
    items: [
      {
        to: '/admin/packages',
        label: 'Packages',
        description: 'Hajj, Umrah & Halal Travel offerings.',
        roles: ['admin'],
      },
      {
        to: '/admin/services',
        label: 'Visas & Services',
        description: 'Visas, passports & support services.',
        roles: ['admin'],
      },
      {
        to: '/admin/media-posts',
        label: 'Travel Stories',
        description: 'Journey highlights and departure stories.',
        roles: ['admin', 'manager'],
      },
      {
        to: '/admin/reviews',
        label: 'Reviews',
        description: 'Moderate public traveler testimonials.',
        roles: ['admin', 'manager'],
      },
      {
        to: '/admin/newsletter',
        label: 'Newsletter',
        description: 'Seasonal campaigns and subscribers.',
        roles: ['admin'],
      },
    ],
  },
  {
    id: 'team',
    label: 'Administration',
    items: [
      {
        to: '/admin/users',
        label: 'Accounts',
        description: 'Customers, managers, and admins.',
        roles: ['admin'],
      },
      {
        to: '/admin/settings',
        label: 'Site Settings',
        description: 'Brand contacts, hero, about & policies.',
        roles: ['admin'],
      },
      {
        to: '/admin/account',
        label: 'My Account',
        description: 'Update your own email and password.',
        roles: ['admin', 'manager'],
      },
    ],
  },
];

export const STAFF_PAGE_META = {
  '/admin': {
    title: 'Operations Dashboard',
    description: 'Overview of customer requests across packages, flights, visas, and consultations.',
  },
  '/admin/requests': {
    title: 'All Requests',
    description: 'Manage packages, flights, visas, passports, and consultations in one unified queue.',
  },
  '/admin/package-bookings': {
    title: 'Package Requests',
    description: 'Review package bookings, passport documents, and staff follow-up.',
  },
  '/admin/notifications': {
    title: 'Notifications',
    description: 'Review recent staff alerts and jump directly to the matching queue.',
  },
  '/admin/flight-bookings': {
    title: 'Flight Requests',
    description: 'Track air ticketing inquiries, routes, and quote follow-up.',
  },
  '/admin/service-inquiries': {
    title: 'Visas & Services',
    description: 'Handle visa, passport, and consultancy inquiries.',
  },
  '/admin/consultations': {
    title: 'Consultations',
    description: 'Manage scheduled private consultation sessions and notes.',
  },
  '/admin/chat': {
    title: 'Customer Chat',
    description: 'Respond to live and recent customer conversations.',
  },
  '/admin/packages': {
    title: 'Packages',
    description: 'Create, organize, and feature Hajj, Umrah, and Halal Travel packages.',
  },
  '/admin/services': {
    title: 'Services',
    description: 'Maintain visa, passport, and advisory service listings.',
  },
  '/admin/reviews': {
    title: 'Reviews',
    description: 'Approve or hide traveler testimonials shown publicly.',
  },
  '/admin/media-posts': {
    title: 'Travel Stories',
    description: 'Publish journey proof, photos, and stories.',
  },
  '/admin/newsletter': {
    title: 'Newsletter',
    description: 'Compose campaigns and manage subscriber records.',
  },
  '/admin/users': {
    title: 'Accounts',
    description: 'Search customers and manage staff permissions.',
  },
  '/admin/settings': {
    title: 'Site Settings',
    description: 'Configure contacts, hero highlights, company story, and legal pages.',
  },
  '/admin/account': {
    title: 'My Account',
    description: 'Update your sign-in email, display name, and staff password.',
  },
};

export function getStaffWorkspaceSections(role) {
  const normalizedRole = String(role || '').toLowerCase();

  return STAFF_WORKSPACE_SECTIONS
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => item.roles.includes(normalizedRole)),
    }))
    .filter((section) => section.items.length > 0);
}

export function isStaffWorkspaceItemActive(pathname, itemPath, matchPaths = null) {
  const normalizedPath = String(pathname || '');
  const normalizedItemPath = String(itemPath || '');

  if (!normalizedPath || !normalizedItemPath) {
    return false;
  }

  if (Array.isArray(matchPaths) && matchPaths.length > 0) {
    return matchPaths.some(
      (candidate) => normalizedPath === candidate || normalizedPath.startsWith(`${candidate}/`),
    );
  }

  if (normalizedItemPath === '/admin') {
    return normalizedPath === '/admin';
  }

  return normalizedPath === normalizedItemPath || normalizedPath.startsWith(`${normalizedItemPath}/`);
}

export function getStaffPageMeta(pathname) {
  const normalizedPath = String(pathname || '');

  if (STAFF_PAGE_META[normalizedPath]) {
    return STAFF_PAGE_META[normalizedPath];
  }

  const partialMatch = Object.keys(STAFF_PAGE_META)
    .filter((routePath) => routePath !== '/admin' && normalizedPath.startsWith(`${routePath}/`))
    .sort((firstPath, secondPath) => secondPath.length - firstPath.length)[0];

  return partialMatch ? STAFF_PAGE_META[partialMatch] : STAFF_PAGE_META['/admin'];
}

export function getStaffPortalEntryPath(user, isAuthenticated) {
  const role = String(user?.role || '').toLowerCase();
  if (isAuthenticated && (role === 'admin' || role === 'manager')) {
    return '/admin';
  }
  return '/staff/login';
}
