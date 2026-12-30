import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';

const StaffLogin = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { staffLogin, user, isAuthenticated } = useAuth();
    const [formData, setFormData] = useState({
        email: location.state?.email || '',
        password: '',
        rememberMe: true,
    });
    const [setupStatus, setSetupStatus] = useState({
        loading: true,
        adminExists: false,
        setupConfigured: false,
        setupAvailable: false,
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (isAuthenticated) {
            navigate(['admin', 'manager'].includes(String(user?.role || '').toLowerCase()) ? '/admin' : '/dashboard', { replace: true });
        }
    }, [isAuthenticated, navigate, user?.role]);

    useEffect(() => {
        let isMounted = true;

        const loadSetupStatus = async () => {
            try {
                const response = await api.get('/auth/admin-setup/status');
                if (isMounted) {
                    setSetupStatus({
                        loading: false,
                        ...response.data,
                    });
                }
            } catch (requestError) {
                if (isMounted) {
                    setSetupStatus((current) => ({
                        ...current,
                        loading: false,
                    }));
                }
            }
        };

        loadSetupStatus();

        return () => {
            isMounted = false;
        };
    }, []);

    const onChange = (event) => {
        const { name, value, type, checked } = event.target;
        setFormData((current) => ({
            ...current,
            [name]: type === 'checkbox' ? checked : value,
        }));
        if (error) {
            setError('');
        }
    };

    const onSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        const result = await staffLogin(formData.email, formData.password, formData.rememberMe);

        if (result.success) {
            navigate('/admin', { replace: true });
            return;
        }

        if (result.redirectTo) {
            navigate(result.redirectTo, { replace: true, state: { email: formData.email } });
            return;
        }

        setError(result.error || 'Staff sign-in failed. Please try again.');
        setLoading(false);
    };

    return (
        <div className="min-h-[calc(100vh-70px)] bg-[#F7F8F6] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
            <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
                <section className="order-2 np-nuur-dark rounded-3xl p-6 text-white shadow-xl sm:p-10 lg:order-1">
                    <p className="mb-4 inline-flex rounded-full border border-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-[#C49A3D]">
                        Staff Access
                    </p>
                    <h2 className="font-display max-w-xl text-3xl font-semibold leading-tight text-white sm:text-5xl">
                        NuurPath Operations Workspace
                    </h2>
                    <p className="mt-4 max-w-2xl text-base leading-7 text-white/72 sm:mt-6 sm:text-lg">
                        This portal is separate from the customer account area. Customers continue to use the standard account login and registration pages, while operations staff use this private workflow.
                    </p>
                    <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2">
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C49A3D]">Managers</h3>
                            <p className="mt-3 text-sm leading-6 text-white/72">
                                Managers do not self-register. They sign in here after an admin creates their account and shares credentials.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C49A3D]">First Admin</h3>
                            <p className="mt-3 text-sm leading-6 text-white/72">
                                The one-time setup route stays closed after the first admin account is created, so staff registration never becomes a public customer flow.
                            </p>
                        </div>
                    </div>
                </section>

                <section className="order-1 rounded-3xl border border-[#E4E8E5] bg-white p-6 shadow-sm sm:p-10 lg:order-2">
                    <div className="mb-8">
                        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9A7422]">Portal Login</p>
                        <h3 className="font-display mt-2 text-3xl font-semibold text-[#081B26]">Sign in to the staff workspace</h3>
                        <p className="mt-2 text-sm leading-6 text-[#4A5A53]">
                            Use the credentials assigned to your admin or manager account.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={onSubmit} className="space-y-5">
                        <div>
                            <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-[#081B26]">Email</label>
                            <input
                                type="email"
                                name="email"
                                autoComplete="username"
                                value={formData.email}
                                onChange={onChange}
                                required
                                className="w-full rounded-2xl border border-[#DCE2DE] bg-[#F7F8F6] px-4 py-3 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422] focus:bg-white"
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-[#081B26]">Password</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    autoComplete="current-password"
                                    value={formData.password}
                                    onChange={onChange}
                                    required
                                    className="w-full rounded-2xl border border-[#DCE2DE] bg-[#F7F8F6] px-4 py-3 pr-16 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422] focus:bg-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((current) => !current)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-[#52626D] transition hover:text-[#081B26]"
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>
                        <label className="flex items-center gap-3 text-sm text-[#495266]">
                            <input
                                type="checkbox"
                                name="rememberMe"
                                checked={formData.rememberMe}
                                onChange={onChange}
                                className="h-4 w-4 rounded border-[#bba97a] text-[#9A7422] focus:ring-[#9A7422]"
                            />
                            Keep this staff session signed in
                        </label>
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex w-full items-center justify-center rounded-full bg-[#081B26] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#0D2B3E] disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {loading ? 'Signing In...' : 'Enter Staff Portal'}
                        </button>
                    </form>

                    <div className="mt-8 space-y-3 text-sm">
                        <Link to="/forgot-password" className="font-semibold text-[#9A7422] transition hover:text-[#5c4b2b]">
                            Forgot your password?
                        </Link>
                        <p className="text-[#5d6471]">
                            Customer account? Use the normal <Link to="/login" className="font-semibold text-[#081B26] underline decoration-[#C49A3D] underline-offset-4">account login</Link>.
                        </p>
                    </div>

                    {!setupStatus.loading && setupStatus.setupAvailable && (
                        <div className="mt-8 rounded-3xl border border-[#C49A3D] bg-[#fbf6e5] p-5">
                            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#9A7422]">First-Time Setup</p>
                            <p className="mt-3 text-sm leading-6 text-[#5c4b2b]">
                                No admin account exists yet. Use the one-time setup flow to create the first admin.
                            </p>
                            <Link
                                to="/staff/setup"
                                className="mt-4 inline-flex rounded-full bg-[#9A7422] px-5 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-white transition hover:bg-[#69572f]"
                            >
                                Create First Admin
                            </Link>
                        </div>
                    )}

                    {!setupStatus.loading && !setupStatus.adminExists && !setupStatus.setupConfigured && (
                        <div className="mt-8 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-800">
                            The server is missing `ADMIN_SETUP_TOKEN`, so first-time admin setup is currently disabled until that environment variable is configured.
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default StaffLogin;
