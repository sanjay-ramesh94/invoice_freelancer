import React, { useState, useEffect } from 'react';
// FIX: Added 'Save' to the imports
import { Plus, User, Mail, MapPin, Phone, Loader2, Trash2, AlertCircle, Save, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';

const Clients = () => {
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [form, setForm] = useState({ name: '', email: '', address: '', mobile: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { authFetch } = useAuth();

    // 1. Fetch Clients on Load
    useEffect(() => {
        fetchClients();
    }, []);

    const fetchClients = async () => {
        try {
            const res = await authFetch('/api/clients');

            // Check if backend returned valid data
            if (!res.ok) {
                if (res.status === 404) throw new Error("Server route not found. Did you restart the server?");
                throw new Error("Failed to fetch clients");
            }

            const data = await res.json();
            setClients(data.reverse()); // Newest first
        } catch (err) {
            console.error("Error loading clients:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // 2. Handle Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const res = await authFetch('/api/clients', {
                method: 'POST',
                body: JSON.stringify(form)
            });

            if (res.ok) {
                const newClient = await res.json();
                setClients([newClient, ...clients]); // Add to top of list
                setForm({ name: '', email: '', address: '', mobile: '' }); // Clear form
                toast.success("Client Added Successfully!");
            } else {
                toast.error("Failed to save client");
            }
        } catch (error) {
            console.error(error);
            toast.error("Server Error");
        } finally {
            setIsSubmitting(false);
        }
    };

    // 3. Handle Delete (Optional - requires backend support)
    const handleDelete = (id) => {
        // Just UI removal for now unless you added the DELETE route to server
        setClients(clients.filter(c => c._id !== id));
        toast.success("Client removed from list");
    };

    return (
        <div className="max-w-6xl mx-auto font-sans text-slate-800 p-4">
            <h1 className="text-2xl font-bold mb-8 text-slate-900">Client Address Book</h1>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 flex items-center gap-2 border border-red-200">
                    <AlertCircle size={20} />
                    <strong>Error:</strong> {error}
                </div>
            )}

            <div className="grid gap-8 lg:grid-cols-[1fr,1.5fr]">

                {/* LEFT: Add Client Form */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-fit">
                    <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                        <Plus size={20} className="text-blue-600" /> Add New Client
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Client Name <span className="text-red-500">*</span></label>
                            <input
                                required
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                                placeholder="e.g. ABC Media"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
                            <input
                                type="email"
                                value={form.email}
                                onChange={e => setForm({ ...form, email: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:border-blue-500 transition"
                                placeholder="client@company.com"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Phone</label>
                            <input
                                value={form.mobile}
                                onChange={e => setForm({ ...form, mobile: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:border-blue-500 transition"
                                placeholder="+91 98765..."
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Address</label>
                            <textarea
                                value={form.address}
                                onChange={e => setForm({ ...form, address: e.target.value })}
                                className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:border-blue-500 transition"
                                placeholder="Street, City, State"
                                rows="3"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-slate-900 text-white py-2.5 rounded-lg hover:bg-slate-800 transition flex justify-center items-center gap-2 disabled:opacity-50"
                        >
                            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                            {isSubmitting ? 'Saving...' : 'Save Client'}
                        </button>
                    </form>
                </div>

                {/* RIGHT: Client List */}
                <div className="space-y-4">
                    {loading ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-3">
                                    <div className="flex gap-3">
                                        <Skeleton className="h-10 w-10 rounded-full" />
                                        <div className="space-y-2 flex-1">
                                            <Skeleton className="h-4 w-3/4" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </div>
                                    </div>
                                    <Skeleton className="h-20 w-full rounded" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            {clients.map(client => (
                                <div key={client._id} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 hover:border-blue-400 transition group relative">
                                    <button
                                        onClick={() => handleDelete(client._id)}
                                        className="absolute top-3 right-3 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                                        title="Remove from list"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                    {/* Portal Link Button */}
                                    <button
                                        onClick={() => {
                                            const url = `${window.location.origin}/portal/${client.portalKey}`;
                                            navigator.clipboard.writeText(url);
                                            toast.success("Portal Link Copied!");
                                        }}
                                        className="absolute top-3 right-10 text-slate-300 hover:text-blue-500 opacity-0 group-hover:opacity-100 transition"
                                        title="Copy Portal Link"
                                    >
                                        <Copy size={16} />
                                    </button>

                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-50 to-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg border border-blue-200">
                                            {client.name ? client.name.charAt(0).toUpperCase() : <User size={18} />}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-800 leading-tight">{client.name}</h3>
                                            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-mono mt-0.5">
                                                ID: {client._id.slice(-4)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-2 text-sm text-slate-600 border-t border-slate-50 pt-3 mt-1">
                                        {client.email ? (
                                            <div className="flex items-center gap-2 text-slate-700 truncate" title={client.email}>
                                                <Mail size={14} className="text-slate-400 shrink-0" />
                                                <span className="truncate">{client.email}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-slate-300 italic"><Mail size={14} /> No Email</div>
                                        )}

                                        {client.mobile ? (
                                            <div className="flex items-center gap-2 text-slate-700">
                                                <Phone size={14} className="text-slate-400 shrink-0" />
                                                {client.mobile}
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-slate-300 italic"><Phone size={14} /> No Mobile</div>
                                        )}

                                        {client.address ? (
                                            <div className="flex items-start gap-2 text-slate-700">
                                                <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                                                <span className="text-xs leading-relaxed">{client.address}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-start gap-2 text-slate-300 italic"><MapPin size={14} /> No Address</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {!loading && clients.length === 0 && (
                        <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-12 text-center flex flex-col items-center">
                            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                                <User size={32} className="text-gray-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-800">No clients yet</h3>
                            <p className="text-gray-500 text-sm max-w-xs mx-auto mb-1">Add your first client to speed up invoice creation.</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default Clients;