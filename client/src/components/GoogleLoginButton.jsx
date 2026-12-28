import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const GOOGLE_CLIENT_ID = (process.env.REACT_APP_GOOGLE_CLIENT_ID || '').trim();
export const isGoogleAuthConfigured = Boolean(GOOGLE_CLIENT_ID);

const GoogleLoginButton = ({ onErrorMessage, onSuccess: onGoogleSuccess }) => {
    const { googleLogin } = useAuth();
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!GOOGLE_CLIENT_ID) {
        return null;
    }

    const reportError = (message) => {
        if (typeof onErrorMessage === 'function') {
            onErrorMessage(message);
            return;
        }
        console.error(message);
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        setIsSubmitting(true);
        const result = await googleLogin(credentialResponse?.credential);
        setIsSubmitting(false);

        if (result.success) {
            if (typeof onGoogleSuccess === 'function') {
                onGoogleSuccess(result);
                return;
            }
            navigate('/dashboard');
            return;
        }

        reportError(result.error || 'Google sign-in failed. Please try again.');
    };

    const onError = () => {
        reportError('Google sign-in was cancelled or failed. Please try again.');
    };

    return (
        <div className="mt-4 flex flex-col items-center gap-2" style={{ colorScheme: 'light' }}>
            <div className="inline-flex overflow-hidden rounded-full bg-white p-0.5 shadow-2xs" style={{ colorScheme: 'light' }}>
                <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={onError}
                    text="continue_with"
                    theme="outline"
                    shape="pill"
                />
            </div>
            {isSubmitting && (
                <div className="text-sm text-[#52626D]">Signing you in with Google...</div>
            )}
        </div>
    );
};

export default GoogleLoginButton;
