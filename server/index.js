const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const nodemailer = require('nodemailer');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: '../.env' });

const app = express();
app.use(express.json());
app.use(cors());

// --- 1. DATABASE CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ DB Error:', err));



// --- 2. SCHEMAS ---

// User Schema
const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});
const User = mongoose.model('User', UserSchema);

// Invoice Schema
const InvoiceSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    invoiceNumber: String,
    companyName: String,
    companySubtitle: String,
    companyRole: String,
    billTo: String,
    issuedDate: String,
    dueDate: String,
    paymentUpi: String,
    bankName: String,
    notes: String,
    items: [{ description: String, qty: Number, rate: Number }],
    status: { type: String, default: 'Pending' }
});
const Invoice = mongoose.model('Invoice', InvoiceSchema);

// Client Schema
const ClientSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: String,
    email: String,
    address: String,
    mobile: String,
    portalKey: { type: String, unique: true }
});
const Client = mongoose.models.Client || mongoose.model('Client', ClientSchema);

// Settings Schema
const SettingsSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    upiId: String,
    paymentDetails: String,
    notes: String,
    logo: String,
    brandColor: String,
    bio: String,
    services: String
});
const Settings = mongoose.models.Settings || mongoose.model('Settings', SettingsSchema);

// --- 3. MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: "Access Denied. No token." });

    jwt.verify(token, process.env.JWT_SECRET || 'secret123', (err, user) => {
        if (err) return res.status(403).json({ error: "Invalid Token" });
        req.user = user;
        next();
    });
};

// --- 4. API ROUTES ---

// >>> PUBLIC PORTAL ROUTE
app.get('/api/portal/:key', async (req, res) => {
    try {
        const client = await Client.findOne({ portalKey: req.params.key });
        if (!client) return res.status(404).json({ error: "Invalid Client Portal Link" });

        const owner = await User.findById(client.userId);
        const settings = await Settings.findOne({ userId: client.userId });

        const invoices = await Invoice.find({
            userId: client.userId,
            billTo: client.name
        }).sort({ issuedDate: -1 });

        res.json({
            client: client,
            company: { name: owner.name, email: owner.email, ...settings?._doc },
            invoices: invoices
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// >>> AUTH ROUTES
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ error: "Email already exists" });

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const newUser = new User({ name, email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: "User created successfully" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check user
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ error: "User not found" });

        // Check password
        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) return res.status(400).json({ error: "Invalid password" });

        // Create token
        const token = jwt.sign({ userId: user._id, name: user.name }, process.env.JWT_SECRET || 'secret123', { expiresIn: '7d' });

        res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// >>> INVOICE ROUTES (PROTECTED)
app.post('/api/invoices', authenticateToken, async (req, res) => {
    try {
        const newInvoice = new Invoice({ ...req.body, userId: req.user.userId });
        await newInvoice.save();
        res.status(201).json(newInvoice);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/invoices', authenticateToken, async (req, res) => {
    try {
        const invoices = await Invoice.find({ userId: req.user.userId });
        res.json(invoices);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/invoices/:id', authenticateToken, async (req, res) => {
    try {
        const invoice = await Invoice.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!invoice) return res.status(404).json({ error: "Invoice not found" });
        res.json(invoice);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/invoices/:id', authenticateToken, async (req, res) => {
    try {
        const updatedInvoice = await Invoice.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.userId },
            req.body,
            { new: true }
        );
        res.json(updatedInvoice);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/invoices/:id/status', authenticateToken, async (req, res) => {
    try {
        const { status } = req.body;
        const updatedInvoice = await Invoice.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.userId },
            { status },
            { new: true }
        );
        res.json(updatedInvoice);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/invoices/:id', authenticateToken, async (req, res) => {
    try {
        await Invoice.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
        res.json({ message: 'Deleted successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// >>> CLIENT ROUTES (PROTECTED)
app.post('/api/clients', authenticateToken, async (req, res) => {
    try {
        const portalKey = require('crypto').randomBytes(8).toString('hex');
        const newClient = new Client({ ...req.body, userId: req.user.userId, portalKey });
        await newClient.save();
        res.status(201).json(newClient);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/clients', authenticateToken, async (req, res) => {
    try {
        let clients = await Client.find({ userId: req.user.userId });

        // Lazy Migration
        const updates = [];
        clients = clients.map(client => {
            if (!client.portalKey) {
                client.portalKey = require('crypto').randomBytes(8).toString('hex');
                updates.push(client.save());
            }
            return client;
        });
        if (updates.length > 0) await Promise.all(updates);

        res.json(clients);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// >>> SETTINGS ROUTES (PROTECTED)
app.get('/api/settings', authenticateToken, async (req, res) => {
    try {
        const settings = await Settings.findOne({ userId: req.user.userId });
        res.json(settings || {});
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/settings', authenticateToken, async (req, res) => {
    try {
        const updatedSettings = await Settings.findOneAndUpdate(
            { userId: req.user.userId },
            { ...req.body, userId: req.user.userId },
            { new: true, upsert: true }
        );
        res.json(updatedSettings);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// >>> EMAIL ROUTE (PROTECTED)
app.post('/api/send-email', authenticateToken, async (req, res) => {
    const { to, clientName, invoiceNo, total, items } = req.body;
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });

    const itemsHtml = items.map(item => `<li>${item.description}: ₹${item.rate} x ${item.qty}</li>`).join('');

    try {
        await transporter.sendMail({
            from: `EditLab Accounts <${process.env.EMAIL_USER}>`,
            to,
            subject: `Invoice ${invoiceNo} from EditLab`,
            html: `<h2>Hello ${clientName}</h2><p>Here is invoice <strong>${invoiceNo}</strong>.</p><ul>${itemsHtml}</ul><h3>Total: ₹${total.toLocaleString()}</h3><p>Regards,<br>Sanjay</p>`
        });
        res.json({ message: 'Email sent!' });
    } catch (error) {
        console.error("Email Error:", error);
        res.status(500).json({ error: 'Failed to send email' });
    }
});



// --- 5. START SERVER ---
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});