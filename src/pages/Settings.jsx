import React, { useState, useEffect } from 'react';
import { Save, CreditCard, Loader2, Palette, Image as ImageIcon, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
    const [form, setForm] = useState({
        upiId: '',
        paymentDetails: '',
        notes: '',
        logo: '',
        brandColor: '#2563eb',
        bio: '',
        services: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const { authFetch } = useAuth();

    // 1. Load existing settings
    useEffect(() => {
        authFetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data) setForm({
                    upiId: data.upiId || '',
                    paymentDetails: data.paymentDetails || '',
                    notes: data.notes || '',
                    logo: data.logo || '',
                    brandColor: data.brandColor || '#2563eb',
                    bio: data.bio || '',
                    services: data.services || ''
                });
                setLoading(false);
            })
            .catch(() => {
                toast.error("Failed to load settings");
                setLoading(false);
            });
    }, []);

    // 2. Save settings
    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setForm(prev => ({ ...prev, logo: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await authFetch('/api/settings', {
                method: 'PUT',
                body: JSON.stringify(form)
            });
            toast.success("Settings Saved!");
        } catch (error) {
            toast.error("Error saving settings");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="p-12 text-center text-slate-500">Loading settings...</div>;
    }

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <h1 className="text-2xl font-bold text-slate-900 mb-8 flex items-center gap-2">
                Settings
            </h1>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-8">

                {/* BRAND STUDIO */}
                <div className="border-b border-slate-100 pb-8">
                    <h2 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                        <Palette size={20} className="text-purple-600" /> Brand Studio
                    </h2>
                    <p className="text-sm text-slate-500 mb-6">Customize how your invoices and portal look.</p>

                    <div className="grid md:grid-cols-2 gap-8">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Company Logo</label>
                            <div className="flex items-center gap-4">
                                <div className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center bg-slate-50 overflow-hidden relative">
                                    {form.logo ? (
                                        <img src={form.logo} alt="Logo" className="w-full h-full object-contain" />
                                    ) : (
                                        <ImageIcon className="text-slate-300" />
                                    )}
                                </div>
                                <div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleLogoUpload}
                                        className="text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 mb-2"
                                    />
                                    {form.logo && (
                                        <button onClick={() => setForm(prev => ({ ...prev, logo: '' }))} className="text-xs text-red-500 hover:underline block">Remove Logo</button>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Brand Color</label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="color"
                                    value={form.brandColor}
                                    onChange={e => setForm(prev => ({ ...prev, brandColor: e.target.value }))}
                                    className="w-12 h-12 rounded cursor-pointer border-0 p-0 overflow-hidden"
                                />
                                <div className="text-sm text-slate-600">
                                    <p>Selected Color: <span className="font-mono font-bold">{form.brandColor}</span></p>
                                    <p className="text-xs text-slate-400">Used for buttons, headers, and accents.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* PORTFOLIO SETTINGS */}
                <div className="border-b border-slate-100 pb-8">
                    <h2 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                        <Briefcase size={20} className="text-green-600" /> Mini-Portfolio
                    </h2>
                    <p className="text-sm text-slate-500 mb-6">These details will appear on your Client Portal.</p>

                    <div className="space-y-5">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">About Me / Bio</label>
                            <textarea
                                rows={3}
                                value={form.bio}
                                onChange={e => setForm({ ...form, bio: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                                placeholder="I am a professional video editor with 5 years of experience..."
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">My Services (Comma separated)</label>
                            <input
                                value={form.services}
                                onChange={e => setForm({ ...form, services: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                                placeholder="Video Editing, Thumbnail Design, Motion Graphics"
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <h2 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                        <CreditCard size={20} className="text-blue-600" /> Payment Defaults
                    </h2>
                    <p className="text-sm text-slate-500 mb-6">These details will be automatically filled for new invoices.</p>

                    <div className="space-y-5">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Default UPI ID (For QR Code)</label>
                            <input
                                value={form.upiId}
                                onChange={e => setForm({ ...form, upiId: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                                placeholder="e.g. sanjay@oksbi"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Default Payment Info (Bank Details)</label>
                            <textarea
                                rows={4}
                                value={form.paymentDetails}
                                onChange={e => setForm({ ...form, paymentDetails: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-mono text-sm"
                                placeholder="Bank Name, Account No, IFSC..."
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Default Notes / Terms</label>
                            <textarea
                                rows={3}
                                value={form.notes}
                                onChange={e => setForm({ ...form, notes: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                                placeholder="Thank you for your business..."
                            />
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2.5 rounded-lg hover:bg-slate-800 transition disabled:opacity-50"
                    >
                        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        {saving ? "Saving..." : "Save Defaults"}
                    </button>
                </div>
            </div>
        </div >
    );
}