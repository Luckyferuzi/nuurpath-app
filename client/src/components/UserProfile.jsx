import React, { useState, useEffect } from 'react';
import axios from '../lib/api';

const UserProfile = () => {
    const [profile, setProfile] = useState({
        name: '',
        email: '',
        bio: '',
        contactInfo: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordStatus, setPasswordStatus] = useState({ loading: false, success: '', error: '' });

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await axios.get('/profile');
                setProfile(res.data);
            } catch (err) {
                setError('Failed to load profile.');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleChange = (e) => {
        setProfile({ ...profile, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');
        setError('');
        try {
            await axios.put('/profile', profile);
            setMessage('Profile updated successfully!');
        } catch (err) {
            setError('Failed to update profile.');
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordChange = (e) => {
        setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setPasswordStatus({ loading: true, success: '', error: '' });

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setPasswordStatus({ loading: false, success: '', error: 'New passwords do not match' });
            return;
        }

        try {
            await axios.put('/profile/change-password', {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            setPasswordStatus({ loading: false, success: 'Password updated successfully', error: '' });
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            setPasswordStatus({ loading: false, success: '', error: err.response?.data?.msg || 'Failed to update password' });
        }
    };

    if (loading) {
        return <div className="text-center p-10">Loading profile...</div>;
    }

    return (
        <div className="min-h-[calc(100vh-80px)] bg-[#F7F8F6] py-10 px-4">
        <div className="mx-auto max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A7422] mb-1">Traveler Account</p>
            <h2 className="font-display text-3xl font-semibold text-[#081B26] mb-6">My Profile</h2>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#E4E8E5]">
                {message && <div className="bg-emerald-50 border border-emerald-200 text-[#0B5D3B] p-3 rounded-lg text-sm mb-4">{message}</div>}
                {error && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">{error}</div>}
                
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">Name</label>
                        <input type="text" name="name" value={profile.name || ''} onChange={handleChange} className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm focus:outline-none focus:border-[#081B26]" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">Email</label>
                        <input type="email" name="email" value={profile.email || ''} disabled className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm bg-[#F7F8F6] text-[#4A5A53] cursor-not-allowed" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">Bio</label>
                        <textarea name="bio" value={profile.bio || ''} onChange={handleChange} rows="4" placeholder="Tell us a little about yourself" className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm focus:outline-none focus:border-[#081B26]"></textarea>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">Contact Info (Phone, etc.)</label>
                        <input type="text" name="contactInfo" value={profile.contactInfo || ''} onChange={handleChange} placeholder="e.g., +255 767 770 939" className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm focus:outline-none focus:border-[#081B26]" />
                    </div>
                    <div>
                        <button type="submit" disabled={saving} className="w-full bg-[#081B26] text-white py-3 rounded-full text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#0D2B3E] transition-colors disabled:opacity-50">{saving ? 'Saving...' : 'Save Changes'}</button>
                    </div>
                </form>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#E4E8E5] mt-6">
                <h3 className="font-display text-2xl font-semibold text-[#081B26] mb-4">Change Password</h3>
                {passwordStatus.success && <div className="bg-emerald-50 border border-emerald-200 text-[#0B5D3B] p-3 rounded-lg text-sm mb-4">{passwordStatus.success}</div>}
                {passwordStatus.error && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">{passwordStatus.error}</div>}
                
                <form onSubmit={handlePasswordSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">Current Password</label>
                        <input type="password" name="currentPassword" value={passwordData.currentPassword} onChange={handlePasswordChange} className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm focus:outline-none focus:border-[#081B26]" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">New Password</label>
                        <input type="password" name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm focus:outline-none focus:border-[#081B26]" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#081B26] mb-1.5">Confirm New Password</label>
                        <input type="password" name="confirmPassword" value={passwordData.confirmPassword} onChange={handlePasswordChange} className="w-full p-2.5 border border-[#E4E8E5] rounded-xl text-sm focus:outline-none focus:border-[#081B26]" />
                    </div>
                    <div>
                        <button type="submit" disabled={passwordStatus.loading} className="w-full bg-[#C49A3D] text-[#081B26] py-3 rounded-full text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#d6ad50] transition-colors disabled:opacity-50">{passwordStatus.loading ? 'Updating...' : 'Update Password'}</button>
                    </div>
                </form>
            </div>
        </div>
        </div>
    );
};

export default UserProfile;
