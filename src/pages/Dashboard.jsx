import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, TrendingUp, Users, ArrowUpRight, ArrowRight, CheckCircle, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';


import Skeleton from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const { authFetch } = useAuth();

    // Fetch Invoices from MongoDB
    useEffect(() => {
        authFetch('/api/invoices')
            .then(res => res.json())
            .then(data => {
                setInvoices(data);
                setLoading(false);
            })
            .catch(err => console.error(err));
    }, []);

    // Calculate Totals
    const totalRevenue = invoices.reduce((acc, inv) => {
        const invTotal = inv.items.reduce((sum, item) => sum + (item.qty * item.rate), 0);
        return acc + invTotal;
    }, 0);

    // Prepare Chart Data (Group by Date)
    const chartData = invoices.map(inv => ({
        name: inv.issuedDate,
        amount: inv.items.reduce((sum, item) => sum + (item.qty * item.rate), 0)
    })).slice(0, 7).reverse(); // Last 7 invoices

    return (
        <div className="min-h-screen bg-gray-50 p-8 font-sans">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
                        <p className="text-gray-500">Welcome back, Sanjay</p>
                    </div>
                    <Link
                        to="/create"
                        className="flex items-center gap-2 bg-blue-900 text-white px-6 py-3 rounded-lg hover:bg-blue-800 transition shadow-lg"
                    >
                        <Plus size={20} /> Create New Invoice
                    </Link>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-2xl shadow-xl shadow-blue-900/10 text-white flex flex-col justify-between h-32 hover:scale-[1.02] transition-transform cursor-default">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-blue-100 font-medium text-sm">Total Invoices</p>
                                <h3 className="text-3xl font-bold mt-1">{invoices.length}</h3>
                            </div>
                            <div className="p-2 bg-blue-500/30 rounded-lg backdrop-blur-sm">
                                <FileText size={20} className="text-white" />
                            </div>
                        </div>
                        <div className="text-xs text-blue-200 flex items-center gap-1">
                            <ArrowUpRight size={12} /> +2 this week
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between h-32 hover:border-blue-300 transition-colors">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-slate-500 font-medium text-sm">Total Revenue</p>
                                <h3 className="text-3xl font-bold text-slate-800 mt-1">₹{totalRevenue.toLocaleString()}</h3>
                            </div>
                            <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                                <TrendingUp size={20} />
                            </div>
                        </div>
                        <div className="text-xs text-green-600 font-medium">
                            +12% from last month
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between h-32 hover:border-purple-300 transition-colors">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-slate-500 font-medium text-sm">Active Clients</p>
                                <h3 className="text-3xl font-bold text-slate-800 mt-1">{new Set(invoices.map(i => i.billTo)).size}</h3>
                            </div>
                            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                                <Users size={20} />
                            </div>
                        </div>
                        <div className="text-xs text-slate-400">
                            Lifetime clients
                        </div>
                    </div>
                </div>

                {/* Charts Section (New) */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">Revenue Overview</h2>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(value) => `₹${value}`} />
                                <Tooltip
                                    cursor={{ fill: '#f1f5f9' }}
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Recent Invoices List */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-lg font-bold text-gray-800">Recent Invoices</h2>
                    </div>

                    {loading ? (
                        <div className="p-6 space-y-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="flex gap-4">
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Invoice ID</th>
                                    <th className="px-6 py-4 font-semibold">Client</th>
                                    <th className="px-6 py-4 font-semibold">Date</th>
                                    <th className="px-6 py-4 text-right font-semibold">Amount</th>
                                    <th className="px-6 py-4 text-center font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {invoices.map((inv) => {
                                    const invTotal = inv.items.reduce((sum, item) => sum + (item.qty * item.rate), 0);
                                    return (
                                        <tr key={inv._id} className="hover:bg-gray-50 transition">
                                            <td className="px-6 py-4 font-medium text-gray-900">{inv.invoiceNumber}</td>
                                            <td className="px-6 py-4 text-gray-600">{inv.billTo}</td>
                                            <td className="px-6 py-4 text-gray-500 text-sm">{inv.issuedDate}</td>
                                            <td className="px-6 py-4 text-right font-bold text-gray-800">₹{invTotal.toLocaleString()}</td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${inv.status === 'Paid'
                                                    ? "bg-green-50 text-green-600 border-green-200"
                                                    : "bg-yellow-50 text-yellow-600 border-yellow-200"
                                                    }`}>
                                                    {inv.status === 'Paid' ? <CheckCircle size={10} /> : <Clock size={10} />}
                                                    {inv.status || 'Pending'}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}

                    {invoices.length === 0 && !loading && (
                        <div className="p-12 text-center text-gray-500 flex flex-col items-center">
                            <div className="bg-blue-50 p-4 rounded-full mb-4">
                                <FileText className="text-blue-500" size={32} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-800 mb-1">No invoices created yet</h3>
                            <p className="text-sm text-gray-400 mb-6 max-w-xs mx-auto">Create your first invoice to start tracking your revenue and clients.</p>
                            <Link to="/create" className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition font-medium">
                                <Plus size={18} /> Create First Invoice
                            </Link>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default Dashboard;