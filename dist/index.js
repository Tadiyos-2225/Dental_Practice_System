"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const dotenv_1 = __importDefault(require("dotenv"));
const cors_1 = __importDefault(require("cors"));
const data_source_1 = require("./config/data_source");
const roleSeeder_1 = require("./seed/roleSeeder");
const userSeeder_1 = require("./seed/userSeeder");
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const serviceRoutes_1 = __importDefault(require("./routes/serviceRoutes"));
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
const patientRoutes_1 = __importDefault(require("./routes/patientRoutes"));
const appointmentRoutes_1 = __importDefault(require("./routes/appointmentRoutes"));
const reportRoutes_1 = __importDefault(require("./routes/reportRoutes"));
const roleRoutes_1 = __importDefault(require("./routes/roleRoutes"));
const labRoutes_1 = __importDefault(require("./routes/labRoutes"));
const recordRoutes_1 = __importDefault(require("./routes/recordRoutes"));
const caseReviewRoutes_1 = __importDefault(require("./routes/caseReviewRoutes"));
const medicalCertificateRoutes_1 = __importDefault(require("./routes/medicalCertificateRoutes"));
const patientIntakeRoutes_1 = __importDefault(require("./routes/patientIntakeRoutes"));
const path_1 = __importDefault(require("path"));
const billingRoutes_1 = __importDefault(require("./routes/billingRoutes"));
const notificationHandler_1 = require("./sockets/notificationHandler");
const cardServiceSeeder_1 = require("./seed/cardServiceSeeder");
const dashboardRoutes_1 = __importDefault(require("./routes/dashboardRoutes"));
const appointmentUtilsRoutes_1 = __importDefault(require("./routes/appointmentUtilsRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = (0, http_1.createServer)(app);
(0, notificationHandler_1.initSocketServer)(server);
const allowedDevOrigins = [
    'http://192.168.0.178',
    'http://localhost:3000',
    'http://192.168.3.137',
    'http://localhost:2',
    'http://127.0.0.1:2',
    'http://192.168.0.199:2',
    'http://192.168.0.199',
];
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin)
            return callback(null, true);
        if (allowedDevOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            console.warn(`⚠️ CORS origin: ${origin}`);
            callback(null, true);
        }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"]
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use('/uploads', express_1.default.static(path_1.default.join(process.cwd(), 'uploads')));
app.use('/uploads', express_1.default.static(path_1.default.join(process.cwd(), 'uploads', 'medical_records')));
app.use('/uploads', express_1.default.static(path_1.default.join(process.cwd(), 'uploads', 'lab-results')));
app.use('/users', userRoutes_1.default);
app.use('/auth', authRoutes_1.default);
app.use('/services', serviceRoutes_1.default);
app.use('/patients', patientRoutes_1.default);
app.use('/payments', paymentRoutes_1.default);
app.use('/appointments', appointmentRoutes_1.default);
app.use('/reports', reportRoutes_1.default);
app.use('/roles', roleRoutes_1.default);
app.use('/lab', labRoutes_1.default);
app.use('/record', recordRoutes_1.default);
app.use('/case-reviews', caseReviewRoutes_1.default);
app.use('/certificates', medicalCertificateRoutes_1.default);
app.use('/intake', patientIntakeRoutes_1.default);
app.use('/billing', billingRoutes_1.default);
app.use('/dashboard', dashboardRoutes_1.default);
app.use('/', appointmentUtilsRoutes_1.default);
app.use((err, req, res, next) => {
    console.error("❌ GLOBAL ERROR CAUGHT:");
    console.error("- Message:", err.message);
    console.error("- Code:", err.code);
    console.error("- Status:", err.status || err.statusCode);
    console.error("- Method:", req.method);
    console.error("- URL:", req.originalUrl);
    if (err.stack)
        console.error("- Stack:", err.stack);
    const status = err.status || err.statusCode || 400;
    const message = err.message || "An unexpected error occurred";
    res.status(status).json({
        success: false,
        message: String(message),
        error: process.env.NODE_ENV === "development" ? (err.stack || String(err)) : (err.code || err.name || "Error")
    });
});
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
});
const PORT = Number(process.env.PORT) || 9000;
const HOST = process.env.HOST || '0.0.0.0';
data_source_1.AppDataSource.initialize()
    .then(async () => {
    console.log('✅ Database connected successfully');
    await (0, roleSeeder_1.seedRoles)();
    await (0, userSeeder_1.seedUsers)();
    await (0, cardServiceSeeder_1.seedCardServices)();
    server.listen(PORT, HOST, () => {
        console.log(`🚀 Server running on http://${HOST}:${PORT}`);
    });
})
    .catch((err) => {
    console.error('❌ DB connection error:', err);
});
//# sourceMappingURL=index.js.map