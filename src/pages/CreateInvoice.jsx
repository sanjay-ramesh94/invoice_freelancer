import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import html2pdf from 'html2pdf.js';
import { Printer, Plus, Trash2, Save, Mail, Loader2, Send, Download } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import Combobox from '../components/ui/Combobox';
import { useAuth } from '../context/AuthContext';

export default function CreateInvoice() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const componentRef = useRef();
    const { authFetch } = useAuth();

    // --- 1. STATE MANAGEMENT ---
    const [invoiceData, setInvoiceData] = useState({
        clientName: "",
        invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)}`,
        issueDate: new Date().toISOString().substring(0, 10),
        upiId: "sanjayking375-1@okicici",
        paymentDetails: "Bank: Indian Bank\nAccount: 1234567890\nIFSC: IDIB000X123",
        notes: "Thank you for choosing EditLab by Sanjay. Kindly complete payment within the due date.",
        logo: "",
        brandColor: "#2563eb"
    });

    const [items, setItems] = useState([
        { id: 1, description: "Long-form video edit", qty: 1, rate: 2500 },
        { id: 2, description: "YouTube thumbnail", qty: 1, rate: 200 },
    ]);

    const [savedClients, setSavedClients] = useState([]);

    // UI States
    const [isSaving, setIsSaving] = useState(false);

    // Email States
    const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
    const [emailTo, setEmailTo] = useState("");
    const [isSending, setIsSending] = useState(false);



    // --- 2. FETCH DATA (Clients & Invoice if Editing) ---
    useEffect(() => {
        // Fetch Clients
        authFetch('/api/clients')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setSavedClients(data);
                else setSavedClients([]);
            })
            .catch(err => {
                console.error("Failed to load clients", err);
            });

        // Fetch Settings (Defaults) ONLY if NOT editing
        if (!isEditMode) {
            authFetch('/api/settings')
                .then(res => res.json())
                .then(data => {
                    if (data) {
                        setInvoiceData(prev => ({
                            ...prev,
                            upiId: data.upiId || prev.upiId,
                            paymentDetails: data.paymentDetails || prev.paymentDetails,
                            notes: data.notes || prev.notes,
                            logo: data.logo || "",
                            brandColor: data.brandColor || "#2563eb"
                        }));
                    }
                });
        }

        // Fetch Invoice if Editing
        if (isEditMode) {
            authFetch(`/api/invoices/${id}`)
                .then(res => res.json())
                .then(data => {
                    if (data) {
                        setInvoiceData({
                            clientName: data.billTo || "",
                            invoiceNo: data.invoiceNumber || "",
                            issueDate: data.issuedDate || "",
                            upiId: data.paymentUpi || "",
                            paymentDetails: data.bankName || "",
                            notes: data.notes || ""
                        });
                        if (data.items) setItems(data.items);
                    }
                })
                .catch(err => toast.error("Failed to load invoice"));
        }
    }, [isEditMode, id]);

    // --- 3. CALCULATIONS ---
    const subtotal = useMemo(() =>
        items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.rate) || 0), 0),
        [items]
    );
    const total = subtotal;

    // --- 4. HANDLERS ---
    const handleMetaChange = (field, value) => {
        setInvoiceData(prev => ({ ...prev, [field]: value }));
    };

    const handleClientSelect = (value) => {
        setInvoiceData(prev => ({ ...prev, clientName: value }));
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { id: Date.now(), description: "", qty: 1, rate: 0 }]);
    };

    const removeItem = (index) => {
        setItems(items.filter((_, i) => i !== index));
    };

    // --- 5. ACTIONS ---
    const saveInvoice = async () => {
        setIsSaving(true);
        try {
            const payload = {
                ...invoiceData,
                items,
                billTo: invoiceData.clientName,
                invoiceNumber: invoiceData.invoiceNo,
                issuedDate: invoiceData.issueDate
            };

            const url = isEditMode
                ? `/api/invoices/${id}`
                : `/api/invoices`;

            const method = isEditMode ? 'PUT' : 'POST';

            const response = await authFetch(url, {
                method: method,
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                toast.success(isEditMode ? 'Invoice Updated!' : 'Invoice Saved Successfully!');
                setTimeout(() => navigate('/history'), 1000);
            } else {
                toast.error('Failed to save invoice.');
            }
        } catch (error) {
            console.error("Error saving:", error);
            toast.error('Error connecting to server.');
        } finally {
            setIsSaving(false);
        }
    };

    // --- EMAIL LOGIC ---
    const openEmailModal = () => setIsEmailModalOpen(true);

    const handleSendEmail = async () => {
        if (!emailTo) {
            toast.error("Please enter an email address");
            return;
        }
        setIsSending(true);
        try {
            const response = await authFetch('/api/send-email', {
                method: 'POST',
                body: JSON.stringify({
                    to: emailTo,
                    clientName: invoiceData.clientName,
                    invoiceNo: invoiceData.invoiceNo,
                    total: total,
                    items: items
                })
            });

            if (response.ok) {
                toast.success(`Email sent to ${emailTo}!`);
                setIsEmailModalOpen(false);
                setEmailTo("");
            } else {
                toast.error("Failed to send email.");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error sending email.");
        } finally {
            setIsSending(false);
        }
    };



    const handlePrint = useReactToPrint({
        content: () => componentRef.current,
        documentTitle: `Invoice-${invoiceData.invoiceNo}`,
    });

    const handleDownloadPDF = () => {
        const element = componentRef.current;
        const opt = {
            margin: [0.5, 0.5],
            filename: `Invoice-${invoiceData.invoiceNo}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
        };

        // Use toast.promise for better UX
        toast.promise(
            html2pdf().set(opt).from(element).save(),
            {
                loading: 'Generating PDF...',
                success: 'PDF Downloaded!',
                error: 'Failed to generate PDF'
            }
        );
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6 md:p-8 font-sans">
            <div className="max-w-7xl mx-auto mb-6 flex justify-between items-center print:hidden">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-4">
                        <h1 className="text-2xl font-bold text-gray-800">{isEditMode ? 'Edit Invoice' : 'New Invoice'}</h1>
                    </div>
                </div>
                <div className="flex gap-3">


                    {/* EMAIL BUTTON */}
                    <button
                        onClick={openEmailModal}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-purple-600 text-white px-5 py-2.5 rounded-lg hover:bg-purple-700 transition shadow-lg disabled:opacity-50"
                    >
                        <Mail size={18} /> Email
                    </button>

                    {/* SAVE BUTTON */}
                    <button
                        onClick={saveInvoice}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition shadow-lg disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        {isSaving ? 'Saving...' : (isEditMode ? 'Update' : 'Save')}
                    </button>

                    {/* PDF DOWNLOAD BUTTON (New) */}
                    <button
                        onClick={handleDownloadPDF}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-lg hover:bg-slate-800 transition shadow-lg disabled:opacity-50"
                    >
                        <Download size={18} /> Download
                    </button>

                    {/* PRINT BUTTON */}
                    <button
                        onClick={handlePrint}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-white text-slate-800 border border-slate-300 px-5 py-2.5 rounded-lg hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
                    >
                        <Printer size={18} /> Print
                    </button>
                </div>
            </div>

            {/* --- EMAIL MODAL --- */}
            <Modal isOpen={isEmailModalOpen} onClose={() => setIsEmailModalOpen(false)} title="Send Invoice by Email">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Email</label>
                        <input
                            type="email"
                            placeholder="client@example.com"
                            value={emailTo}
                            onChange={(e) => setEmailTo(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition"
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button onClick={() => setIsEmailModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" disabled={isSending}>Cancel</button>
                        <button onClick={handleSendEmail} disabled={isSending} className="flex items-center gap-2 bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition shadow-md disabled:opacity-50">
                            {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                            {isSending ? 'Sending...' : 'Send Invoice'}
                        </button>
                    </div>
                </div>
            </Modal>



            <div className="grid gap-8 lg:grid-cols-[1fr,1.3fr] max-w-7xl mx-auto">
                {/* --- LEFT: EDITOR FORM --- */}
                <div className="space-y-6 print:hidden">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
                        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Invoice Details</h2>
                        <div className="grid gap-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 mb-1 block">Client</label>
                                <div className="space-y-3">
                                    <Combobox
                                        options={savedClients.map(c => ({ label: c.name, value: c.name }))}
                                        value={invoiceData.clientName}
                                        onChange={handleClientSelect}
                                        placeholder="Select or search client..."
                                    />

                                    <div className="relative">
                                        <div className="absolute inset-0 flex items-center">
                                            <span className="w-full border-t border-gray-200" />
                                        </div>
                                        <div className="relative flex justify-center text-xs uppercase">
                                            <span className="bg-white px-2 text-gray-400 italic">Or type manually</span>
                                        </div>
                                    </div>

                                    <input
                                        placeholder="Type Client Name Manually"
                                        value={invoiceData.clientName}
                                        onChange={e => handleMetaChange('clientName', e.target.value)}
                                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 transition"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="Invoice No" value={invoiceData.invoiceNo} onChange={e => handleMetaChange('invoiceNo', e.target.value)} />
                                <InputGroup label="Issue Date" type="date" value={invoiceData.issueDate} onChange={e => handleMetaChange('issueDate', e.target.value)} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Items</h2>
                            <button onClick={addItem} className="text-xs flex items-center gap-1 bg-blue-50 text-blue-600 font-bold px-3 py-1.5 rounded hover:bg-blue-100 transition">
                                <Plus size={14} /> Add Item
                            </button>
                        </div>
                        <div className="space-y-3">
                            {items.map((item, index) => (
                                <div key={item.id} className="grid grid-cols-[1fr,4rem,5rem,2rem] gap-2 items-start group">
                                    <input placeholder="Description" className="w-full bg-gray-50 border border-gray-200 rounded px-3 py-2 text-sm outline-none" value={item.description} onChange={(e) => handleItemChange(index, "description", e.target.value)} />
                                    <input type="number" placeholder="Qty" className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-2 text-sm text-center outline-none" value={item.qty} onChange={(e) => handleItemChange(index, "qty", e.target.value)} />
                                    <input type="number" placeholder="Rate" className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-2 text-sm text-right outline-none" value={item.rate} onChange={(e) => handleItemChange(index, "rate", e.target.value)} />
                                    <button onClick={() => removeItem(index)} className="text-gray-300 hover:text-red-500 pt-2 flex justify-center transition"><Trash2 size={16} /></button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
                        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Footer Details</h2>
                        <InputGroup label="Your UPI ID (for QR Code)" value={invoiceData.upiId} onChange={e => handleMetaChange('upiId', e.target.value)} />
                        <TextAreaGroup label="Payment Info" value={invoiceData.paymentDetails} onChange={e => handleMetaChange('paymentDetails', e.target.value)} />
                        <TextAreaGroup label="Notes" value={invoiceData.notes} onChange={e => handleMetaChange('notes', e.target.value)} />
                    </div>
                </div>

                {/* --- RIGHT: PREVIEW (Professional White Paper) --- */}
                <div className="print:absolute print:top-0 print:left-0 print:w-full">
                    <div
                        ref={componentRef}
                        className="bg-white p-12 rounded-sm shadow-xl border border-gray-200 min-h-[800px] print:shadow-none print:border-none print:p-0"
                    >
                        {/* Header */}
                        <div className="flex justify-between items-start border-b-2 pb-8 mb-8" style={{ borderColor: invoiceData.brandColor }}>
                            <div className="flex gap-4">
                                {invoiceData.logo && (
                                    <img src={invoiceData.logo} alt="Logo" className="w-20 h-20 object-contain rounded-lg" />
                                )}
                                <div>
                                    <h1 className="text-4xl font-black text-gray-900 tracking-tight" style={{ color: invoiceData.brandColor }}>EDITLAB</h1>
                                    <p className="text-sm font-medium text-gray-500 mt-1">by Sanjay</p>
                                    <p className="text-xs text-gray-400 uppercase tracking-widest mt-2">Freelance Video Editor</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <h2 className="text-2xl font-bold uppercase tracking-widest mb-1" style={{ color: invoiceData.brandColor }}>Invoice</h2>
                                <p className="text-lg font-bold text-gray-900">{invoiceData.invoiceNo}</p>
                                <p className="text-sm text-gray-500 mt-1">Date: {invoiceData.issueDate}</p>
                            </div>
                        </div>

                        {/* Bill To */}
                        <div className="mb-10">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Bill To</p>
                            <h2 className="text-xl font-bold text-gray-900">{invoiceData.clientName || "Client Name"}</h2>
                        </div>

                        {/* Table */}
                        <div className="mb-8">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-gray-300 text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        <th className="py-3">Description</th>
                                        <th className="py-3 text-center">Qty</th>
                                        <th className="py-3 text-right">Rate</th>
                                        <th className="py-3 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item, i) => (
                                        <tr key={i} className="border-b border-gray-100 text-sm">
                                            <td className="py-4 text-gray-800 font-medium">{item.description}</td>
                                            <td className="py-4 text-center text-gray-600">{item.qty}</td>
                                            <td className="py-4 text-right text-gray-600">₹{Number(item.rate).toLocaleString()}</td>
                                            <td className="py-4 text-right font-bold text-gray-900">₹{(Number(item.qty) * Number(item.rate)).toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer Section */}
                        <div className="grid grid-cols-2 gap-12 pt-4">
                            {/* Left: Notes & Bank */}
                            <div className="space-y-6">
                                {/* QR CODE GENERATOR */}
                                {invoiceData.upiId && total > 0 && (
                                    <div className="flex items-center gap-4 bg-gray-50 p-3 rounded border border-gray-200 print:bg-white print:border-gray-300">
                                        <div className="bg-white p-1">
                                            <QRCodeCanvas
                                                value={`upi://pay?pa=${invoiceData.upiId}&pn=EditLab&am=${total}&cu=INR`}
                                                size={88}
                                            />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-800">Scan to Pay</p>
                                            <p className="text-[10px] text-gray-500">BHIM UPI / GPay / PhonePe</p>
                                            <p className="text-[10px] font-mono text-gray-900 mt-1">₹{total.toLocaleString()}</p>
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Payment Details</p>
                                    <p className="text-xs text-gray-600 whitespace-pre-line leading-relaxed font-mono bg-gray-50 p-3 rounded print:bg-transparent print:p-0">
                                        {invoiceData.paymentDetails}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Notes</p>
                                    <p className="text-xs text-gray-500 leading-relaxed">
                                        {invoiceData.notes}
                                    </p>
                                </div>
                            </div>

                            {/* Right: Totals */}
                            <div className="flex flex-col justify-start">
                                <div className="space-y-3">
                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>Subtotal</span>
                                        <span>₹{subtotal.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between text-sm text-gray-600 border-b border-gray-200 pb-3">
                                        <span>Tax (0%)</span>
                                        <span>₹0</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-1">
                                        <span className="text-lg font-bold text-gray-900">Total</span>
                                        <span className="text-2xl font-bold text-gray-900">₹{total.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-20 border-t border-gray-100 pt-8 text-center">
                            <p className="text-xs text-gray-400 italic">Thank you for your business</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const InputGroup = ({ label, type = "text", value, onChange }) => (
    <div><label className="text-xs font-bold text-gray-500 mb-1 block">{label}</label><input type={type} value={value} onChange={onChange} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 outline-none" /></div>
);
const TextAreaGroup = ({ label, value, onChange }) => (
    <div><label className="text-xs font-bold text-gray-500 mb-1 block">{label}</label><textarea rows={3} value={value} onChange={onChange} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 outline-none resize-none" /></div>
);