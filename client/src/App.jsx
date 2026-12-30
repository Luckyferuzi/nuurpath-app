import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, matchPath } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { getStaffPortalEntryPath } from './lib/staffWorkspace.js';
import { PublicContentProvider } from './contexts/PublicContentContext.jsx';
import { StaffNotificationsProvider } from './contexts/StaffNotificationsContext.jsx';
import PackageList from './components/PackageList.jsx';
import PackageDetails from './components/PackageDetails.jsx';
import TravelStoriesPage from './components/TravelStoriesPage.jsx';
import TravelStoryDetails from './components/TravelStoryDetails.jsx';
import Navbar from './components/Navbar.jsx';
import BookingForm from './components/BookingForm.jsx';
import PrivateConsultationBooking from './components/PrivateConsultationBooking.jsx';
import FlightBookingForm from './components/FlightBookingForm.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import PrivateRoute from './components/PrivateRoute.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import RequestsWorkspace from './components/staff/RequestsWorkspace.jsx';
import ManageUsers from './components/ManageUsers.jsx';
import MyAccountAdmin from './components/MyAccountAdmin.jsx';
import ManageServices from './components/ManageServices.jsx';
import ServiceInquiryForm from './components/ServiceInquiryForm.jsx';
import ManagePackages from './components/ManagePackages.jsx';
import ManageReviews from './components/ManageReviews.jsx';
import ManageMediaPosts from './components/ManageMediaPosts.jsx';
import ManageNewsletter from './components/ManageNewsletter.jsx';
import SiteSettingsAdmin from './components/SiteSettingsAdmin.jsx';
import StaffNotificationsPage from './components/StaffNotificationsPage.jsx';
import Login from './components/Login.jsx';
import StaffLogin from './components/StaffLogin.jsx';
import AdminSetup from './components/AdminSetup.jsx';
import ChatComponent from './components/ChatComponent.jsx';
import Register from './components/Register.jsx';
import ForgotPassword from './components/ForgotPassword.jsx';
import ResetPassword from './components/ResetPassword.jsx';
import ContactUs from './components/ContactUs.jsx';
import UserDashboard from './components/UserDashboard.jsx';
import UserProfile from './components/UserProfile.jsx';
import TermsAndConditions from './components/TermsAndConditions.jsx';
import PrivacyPolicy from './components/PrivacyPolicy.jsx';
import NewsletterPreferencesPage from './components/NewsletterPreferencesPage.jsx';
import Footer from './components/Footer.jsx';
import Home from './components/Home.jsx';
import ChatWidget from './ChatWidget.jsx';
import WhatsAppButton from './components/WhatsAppButton.jsx';
import WishlistPage from './components/WishlistPage.jsx';
import Team from './components/Team.jsx';
import VerifyEmail from './components/VerifyEmail.jsx';
import StaffPortalHeader from './components/StaffPortalHeader.jsx';
import StaffWorkspaceLayout from './components/StaffWorkspaceLayout.jsx';
import NotFoundPage from './components/NotFoundPage.jsx';
import ScrollToTopOnRouteChange from './components/ScrollToTopOnRouteChange.jsx';
import './App.css';

const GOOGLE_CLIENT_ID = (process.env.REACT_APP_GOOGLE_CLIENT_ID || '').trim();
const FOOTER_COMPACT_PATTERNS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password/:token',
  '/verify-email/:token',
  '/newsletter/preferences',
  '/dashboard',
  '/wishlist',
  '/profile',
];

const matchesPattern = (patterns, pathname) => patterns.some((pattern) => matchPath({ path: pattern, end: true }, pathname));

const getPublicFooterVariant = (pathname) => (
  matchesPattern(FOOTER_COMPACT_PATTERNS, pathname) ? 'compact' : 'full'
);

function AppFrame() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const isAdminWorkspaceRoute = location.pathname.startsWith('/admin');
  const isStaffPortalRoute = location.pathname.startsWith('/staff') || isAdminWorkspaceRoute;
  const showStandaloneStaffHeader = location.pathname.startsWith('/staff');
  const footerVariant = !isStaffPortalRoute ? getPublicFooterVariant(location.pathname) : 'none';

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;
      const isSKey = event.code === 'KeyS' || String(event.key || '').toLowerCase() === 's';
      if (!isSKey) return;

      const targetTag = String(event.target?.tagName || '').toUpperCase();
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT' || event.target?.isContentEditable) {
        return;
      }

      event.preventDefault();
      navigate(getStaffPortalEntryPath(user, isAuthenticated));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated, navigate, user]);

  return (
    <PublicContentProvider enabled={!isStaffPortalRoute}>
      <div className="App">
        <ScrollToTopOnRouteChange />
        {showStandaloneStaffHeader ? <StaffPortalHeader /> : !isAdminWorkspaceRoute ? <Navbar /> : null}
        <main className="flex-1 bg-white">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/packages" element={<PackageList />} />
            <Route path="/packages/:id" element={<PackageDetails />} />
            <Route path="/stories" element={<TravelStoriesPage />} />
            <Route path="/stories/:id" element={<TravelStoryDetails />} />
            <Route path="/book/:packageId" element={<BookingForm />} />
            <Route path="/book-consultation" element={<PrivateConsultationBooking />} />
            <Route path="/book-flight" element={<FlightBookingForm />} />
            <Route path="/services/request" element={<ServiceInquiryForm />} />
            <Route path="/services/:serviceId/request" element={<ServiceInquiryForm />} />
            <Route path="/about" element={<Team />} />
            <Route path="/team" element={<Team />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/contact" element={<ContactUs />} />
            <Route path="/terms" element={<TermsAndConditions />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/newsletter/preferences" element={<NewsletterPreferencesPage />} />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/staff/login" element={<StaffLogin />} />
            <Route path="/staff/setup" element={<AdminSetup />} />

            <Route element={<PrivateRoute />}>
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/profile" element={<UserProfile />} />
            </Route>

            {/* Staff & Admin Routes */}
            <Route element={<AdminRoute allowedRoles={['admin', 'manager']} />}>
              <Route path="/admin" element={<StaffNotificationsProvider><StaffWorkspaceLayout /></StaffNotificationsProvider>}>
                <Route index element={<AdminDashboard />} />
                <Route path="requests" element={<RequestsWorkspace defaultTab="all" />} />
                <Route path="package-bookings" element={<RequestsWorkspace defaultTab="packages" />} />
                <Route path="flight-bookings" element={<RequestsWorkspace defaultTab="flights" />} />
                <Route path="service-inquiries" element={<RequestsWorkspace defaultTab="services" />} />
                <Route path="consultations" element={<RequestsWorkspace defaultTab="consultations" />} />
                <Route path="notifications" element={<StaffNotificationsPage />} />
                <Route path="reviews" element={<ManageReviews />} />
                <Route path="media-posts" element={<ManageMediaPosts />} />
                <Route path="chat" element={<ChatComponent />} />
                <Route path="account" element={<MyAccountAdmin />} />
                <Route
                  element={(
                    <AdminRoute
                      allowedRoles={['admin']}
                      permissionTitle="Admin Access Required"
                      permissionMessage="Only admin accounts can manage accounts, offerings, newsletter campaigns, and site settings."
                      fallbackPath="/admin"
                    />
                  )}
                >
                  <Route path="users" element={<ManageUsers />} />
                  <Route path="services" element={<ManageServices />} />
                  <Route path="packages" element={<ManagePackages />} />
                  <Route path="newsletter" element={<ManageNewsletter />} />
                  <Route path="settings" element={<SiteSettingsAdmin />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        {!isStaffPortalRoute && (
          <>
            {footerVariant !== 'none' ? <Footer variant={footerVariant} /> : null}
            <WhatsAppButton />
            <ChatWidget />
          </>
        )}
      </div>
    </PublicContentProvider>
  );
}

function App() {
  const appContent = (
    <AuthProvider>
      <Router>
        <AppFrame />
      </Router>
    </AuthProvider>
  );

  if (!GOOGLE_CLIENT_ID) {
    return appContent;
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      {appContent}
    </GoogleOAuthProvider>
  );
}

export default App;
