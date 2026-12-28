import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from '../lib/api';

const VerifyEmail = () => {
    const { token } = useParams();
    const [status, setStatus] = useState('verifying'); // verifying, success, error
    const [message, setMessage] = useState('');

    useEffect(() => {
        const verify = async () => {
            try {
                const res = await axios.post(`/auth/verify-email`, { token });
                setStatus('success');
                setMessage(res.data.msg);
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.msg || 'Verification failed. Invalid or expired token.');
            }
        };

        if (token) {
            verify();
        }
    }, [token]);

    return (
        <div className="min-h-[calc(100vh-80px)] bg-[#F7F8F6] px-4 py-16 flex items-center justify-center">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#E4E8E5] text-center max-w-md w-full">
                {status === 'verifying' && (
                    <div>
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#081B26] mx-auto mb-4"></div>
                        <h2 className="font-display text-2xl font-semibold text-[#081B26]">Verifying Email...</h2>
                    </div>
                )}
                {status === 'success' && (
                    <div>
                        <div className="text-[#0B5D3B] text-5xl mb-4">✓</div>
                        <h2 className="font-display text-3xl font-semibold text-[#081B26] mb-2">Email Verified</h2>
                        <p className="text-sm text-[#4A5A53] mb-6">{message}</p>
                        <Link to="/login" className="inline-flex bg-[#081B26] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#0D2B3E] transition-colors">
                            Sign In Now
                        </Link>
                    </div>
                )}
                {status === 'error' && (
                    <div>
                        <div className="text-red-500 text-5xl mb-4">✕</div>
                        <h2 className="font-display text-3xl font-semibold text-[#081B26] mb-2">Verification Failed</h2>
                        <p className="text-sm text-[#4A5A53] mb-6">{message}</p>
                        <Link to="/login" className="text-sm text-[#0B5694] font-semibold hover:underline">
                            Back to Sign In
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VerifyEmail;