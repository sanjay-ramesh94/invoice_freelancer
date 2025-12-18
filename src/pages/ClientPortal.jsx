import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FileText, CheckCircle, Clock, Send, Briefcase, Mail, X, ArrowRight, CreditCard } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import API_BASE_URL from '../config';
import Skeleton from '../components/ui/Skeleton';

export default function ClientPortal() {
    const { key } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [selectedPaymentAmount, setSelectedPaymentAmount] = useState(0);

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/portal/${key}`)
            .then(res => {
                if (!res.ok) throw new Error("Invalid Portal Link");
                return res.json();
            })
            .then(data => {
                setData(data);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, [key]);

    if (loading) return <div className="p-10 max-w-4xl mx-auto"><Skeleton className="h-64 w-full" /></div>;
    if (error) return <div className="min-h-screen flex items-center justify-center text-red-500 font-bold">{error}</div>;

    const { client, company, invoices } = data;
    const totalDue = invoices.filter(i => i.status === 'Pending').reduce((sum, i) => sum + i.items.reduce((s, item) => s + (item.qty * item.rate), 0), 0);

    const handlePayNow = (amount) => {
        setSelectedPaymentAmount(amount);
        setPaymentModalOpen(true);
    };

    return (
        <div className="min-h-screen bg-gray-50 font-sans p-6 pb-20">
            {/* PAYMENT MODAL */}
            {paymentModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white max-w-sm w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6 bg-slate-900 text-white flex justify-between items-start">
                            <div>
                                <h3 className="text-lg font-bold">Make Payment</h3>
                                <p className="text-slate-400 text-xs">Scan to pay securely via UPI</p>
                            </div>
                            <button onClick={() => setPaymentModalOpen(false)} className="text-slate-400 hover:text-white transition">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-8 flex flex-col items-center gap-6">
                            <div className="text-center">
                                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Total Amount</p>
                                <p className="text-4xl font-black text-slate-900">₹{selectedPaymentAmount.toLocaleString()}</p>
                            </div>

                            <div className="bg-white p-4 rounded-xl border-2 border-slate-100 shadow-sm">
                                {company.upiId ? (
                                    <QRCodeCanvas
                                        value={`upi://pay?pa=${company.upiId}&pn=${company.name.replace(/ /g, '%20')}&am=${selectedPaymentAmount}&cu=INR`}
                                        size={200}
                                        level={"H"}
                                    />
                                ) : (
                                    <div className="w-[200px] h-[200px] flex items-center justify-center bg-slate-100 text-slate-400 text-xs text-center p-4">
                                        No UPI ID configured by the freelancer.
                                    </div>
                                )}
                            </div>

                            {company.upiId && (
                                <p className="text-center text-xs text-slate-400 max-w-[200px]">
                                    Scan with GPay, PhonePe, Paytm, or any UPI App.
                                </p>
                            )}

                            <div className="w-full bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                                <p className="text-xs text-slate-500 mb-1">Paying manually?</p>
                                <p className="text-sm font-bold text-slate-800 font-mono select-all">
                                    {company.upiId || "Ask for payment details"}
                                </p>
                            </div>
                        </div>

                        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
                            <button onClick={() => setPaymentModalOpen(false)} className="text-sm font-bold text-blue-600 hover:underline">
                                I have completed the payment
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="max-w-4xl mx-auto space-y-8">

                {/* Header */}
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-2" style={{ backgroundColor: company.brandColor || '#2563eb' }}></div>
                    {company.logo && (
                        <img src={company.logo} alt="Company Logo" className="w-24 h-24 object-contain mx-auto mb-4" />
                    )}
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight mb-2">Billing Portal</h1>
                    <p className="text-slate-500">Prepared for <span className="font-bold text-slate-900">{client.name}</span></p>
                    <p className="text-xs text-slate-400 mt-1">by {company.name}</p>
                </div>

                {/* MINI PORTFOLIO SECTION */}
                {(company.bio || company.services) && (
                    <div className="grid md:grid-cols-[1.5fr,1fr] gap-6">
                        {/* Bio */}
                        {company.bio && (
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                                    <FileText size={18} className="text-purple-500" /> About {company.name}
                                </h3>
                                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                                    {company.bio}
                                </p>
                            </div>
                        )}

                        {/* Services & Contact */}
                        <div className="space-y-6">
                            {company.services && (
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                                        <Briefcase size={18} className="text-blue-500" /> Services
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {company.services.split(',').map((u, i) => (
                                            <span key={i} className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full">
                                                {u.trim()}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                                    <Mail size={18} className="text-green-500" /> Contact
                                </h3>
                                <a href={`mailto:${company.email}`} className="text-sm text-blue-600 hover:underline block mb-1">
                                    {company.email}
                                </a>
                                <p className="text-xs text-slate-400">Feel free to reach out for new projects!</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Outstanding Balance Card */}
                <div className="p-8 rounded-2xl shadow-xl text-white flex justify-between items-center transition-transform hover:scale-[1.01]" style={{ backgroundColor: company.brandColor || '#2563eb' }}>
                    <div>
                        <p className="text-blue-100 font-bold uppercase text-xs tracking-wider mb-1">Total Outstanding</p>
                        <h2 className="text-4xl font-bold mb-4">₹{totalDue.toLocaleString()}</h2>
                        {totalDue > 0 && (
                            <button
                                onClick={() => handlePayNow(totalDue)}
                                className="bg-white text-slate-900 px-6 py-2.5 rounded-full font-bold text-sm hover:shadow-lg hover:bg-slate-50 transition flex items-center gap-2"
                            >
                                Pay Now <ArrowRight size={16} />
                            </button>
                        )}
                    </div>
                    <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm">
                        <CreditCard size={48} className="text-white/80" />
                    </div>
                </div>

                {/* Invoices List */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-6 border-b border-slate-100">
                        <h2 className="font-bold text-lg text-slate-800">Invoice History</h2>
                    </div>
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-bold border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Invoice #</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {invoices.map(inv => {
                                const total = inv.items.reduce((acc, i) => acc + (i.qty * i.rate), 0);
                                return (
                                    <tr key={inv._id} className="hover:bg-slate-50 transition">
                                        <td className="px-6 py-4 font-mono text-slate-600">{inv.invoiceNumber}</td>
                                        <td className="px-6 py-4 text-slate-500 text-sm">{inv.issuedDate}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${inv.status === 'Paid'
                                                ? "bg-green-50 text-green-600 border-green-200"
                                                : "bg-yellow-50 text-yellow-600 border-yellow-200"
                                                }`}>
                                                {inv.status === 'Paid' ? <CheckCircle size={10} /> : <Clock size={10} />}
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex flex-col items-end gap-1">
                                                <span className="font-bold text-slate-800">₹{total.toLocaleString()}</span>
                                                {inv.status !== 'Paid' && (
                                                    <button
                                                        onClick={() => handlePayNow(total)}
                                                        className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                                                    >
                                                        Pay Now <ArrowRight size={10} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

            </div>
        </div>
    );
}
