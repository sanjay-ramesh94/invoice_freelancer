import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Eye, Search, FileX, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';

const History = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const { authFetch } = useAuth();

    // 1. Fetch Data on Load
    useEffect(() => {
        fetchInvoices();
    }, []);

    const fetchInvoices = async () => {
        try {
            // FIX: Ensure URL is correct
            const res = await authFetch('/api/invoices');

            // FIX: Check if response is OK (200-299)
            if (!res.ok) {
                throw new Error(`Server Error: ${res.statusText}`);
            }

            const data = await res.json();

            // FIX: Ensure data is an array before reversing
            if (Array.isArray(data)) {
                setInvoices(data.reverse());
            } else {
                setInvoices([]);
            }
        } catch (error) {
            console.error("Error fetching invoices:", error);
            setError("Failed to load invoices. Is the server running?");
        } finally {
            setLoading(false);
        }
    };

    // 2. Delete Handler
    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this invoice?")) return;

        try {
            const res = await authFetch(`/api/invoices/${id}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                setInvoices(invoices.filter(inv => inv._id !== id));
                toast.success("Invoice deleted");
            } else {
                alert("Failed to delete invoice");
            }
        } catch (error) {
            console.error("Delete error:", error);
            alert("Error deleting invoice");
        }
    };

    // 3. Toggle Status
    const toggleStatus = async (invoice) => {
        const newStatus = invoice.status === 'Paid' ? 'Pending' : 'Paid';

        // Optimistic UI Update
        const updatedInvoices = invoices.map(inv =>
            inv._id === invoice._id ? { ...inv, status: newStatus } : inv
        );
        setInvoices(updatedInvoices);

        try {
            await authFetch(`/api/invoices/${invoice._id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: newStatus })
            });
            toast.success(`Marked as ${newStatus}`);
        } catch (error) {
            console.error(error);
            toast.error("Failed to update status");
            // Revert changes on error
            setInvoices(invoices);
        }
    };

    // 3. Calculate Invoice Total (Helper)
    const calculateTotal = (items) => {
        if (!items || !Array.isArray(items)) return 0;
        return items.reduce((acc, item) => acc + (Number(item.qty) * Number(item.rate)), 0);
    };

    // 4. Filter Logic
    const filteredInvoices = invoices.filter(inv => {
        // Fallback for older data naming conventions
        const client = inv.billTo || inv.clientName || "Unknown Client";
        const id = inv.invoiceNumber || inv.invoiceNo || "Unknown ID";

        return client.toLowerCase().includes(searchTerm.toLowerCase()) ||
            id.toLowerCase().includes(searchTerm.toLowerCase());
    });

    return (
        <div className="font-sans text-slate-800">

            {/* Page Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Invoice History</h1>
                    <p className="text-sm text-slate-500">Manage and track your past bills</p>
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search client or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 text-sm shadow-sm"
                    />
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 flex items-center gap-2 border border-red-200">
                    <AlertCircle size={20} />
                    {error}
                </div>
            )}

            {/* Table Section */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-6">
                        {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="flex gap-4 mb-4 items-center">
                                <Skeleton className="h-4 w-1/6" />
                                <Skeleton className="h-4 w-1/4" />
                                <Skeleton className="h-4 w-1/6" />
                                <Skeleton className="h-4 w-1/6 ml-auto" />
                            </div>
                        ))}
                    </div>
                ) : filteredInvoices.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center text-slate-400">
                        <FileX size={48} className="mb-4 opacity-50" />
                        <p>No invoices found.</p>
                    </div>
                ) : (
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Invoice No</th>
                                <th className="px-6 py-4">Client</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                                <th className="px-6 py-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredInvoices.map((inv) => (
                                <tr key={inv._id} className="hover:bg-slate-50 transition">
                                    <td className="px-6 py-4 font-medium text-blue-600">
                                        {inv.invoiceNumber || inv.invoiceNo}
                                    </td>
                                    <td className="px-6 py-4 text-slate-700 font-medium">
                                        {inv.billTo || inv.clientName}
                                    </td>
                                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">
                                        {inv.issuedDate || inv.issueDate}
                                    </td>
                                    <td className="px-6 py-4">
                                        <button
                                            onClick={() => toggleStatus(inv)}
                                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition ${inv.status === 'Paid'
                                                ? "bg-green-50 text-green-600 border-green-200 hover:bg-green-100"
                                                : "bg-yellow-50 text-yellow-600 border-yellow-200 hover:bg-yellow-100"
                                                }`}
                                        >
                                            {inv.status === 'Paid' ? <CheckCircle size={12} /> : <Clock size={12} />}
                                            {inv.status || 'Pending'}
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 text-right font-bold text-slate-900">
                                        ₹{calculateTotal(inv.items).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 flex justify-center gap-3">
                                        <Link to={`/edit/${inv._id}`} className="text-slate-400 hover:text-blue-600 transition" title="Edit / View">
                                            <Eye size={18} />
                                        </Link>
                                        <button
                                            onClick={() => handleDelete(inv._id)}
                                            className="text-slate-400 hover:text-red-600 transition"
                                            title="Delete"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default History;