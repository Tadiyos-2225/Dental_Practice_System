import express from 'express';
import { createServer } from 'http';
import dotenv from 'dotenv';
import cors from 'cors';
import { AppDataSource } from './config/data_source';
import { seedRoles } from './seed/roleSeeder';
import { seedUsers } from './seed/userSeeder';
import userRoutes from './routes/userRoutes';
import authRoutes from './routes/authRoutes';
import serviceRoutes from './routes/serviceRoutes';
import paymentRoutes from './routes/paymentRoutes';
import patientRoutes from './routes/patientRoutes';
import appointmentRoutes from './routes/appointmentRoutes';
import reportRoutes from './routes/reportRoutes';
import roleRoutes from './routes/roleRoutes';
import labRoutes from './routes/labRoutes'
import recordRoutes from './routes/recordRoutes';
import caseReviewRoutes from './routes/caseReviewRoutes';
import certificateRoutes from './routes/medicalCertificateRoutes';
import intakeRoutes from './routes/patientIntakeRoutes';
import path from 'path';
import billingRoutes from './routes/billingRoutes';
import { initSocketServer } from './sockets/notificationHandler';
import { seedCardServices } from './seed/cardServiceSeeder';
import dashboardRoutes from './routes/dashboardRoutes';
import appointmentUtilsRoutes from './routes/appointmentUtilsRoutes';
dotenv.config();

const app = express();
const server = createServer(app);

initSocketServer(server);

const allowedDevOrigins = [ 
  'http://192.168.0.178',
  'http://localhost:3000',
  'http://192.168.3.137',
  'http://localhost:2',
  'http://127.0.0.1:2',
  'http://192.168.0.199:2',
  'http://192.168.0.199',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedDevOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`⚠️ CORS origin: ${origin}`);
      callback(null, true);
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads', 'medical_records')));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads', 'lab-results')));

app.use('/users', userRoutes);
app.use('/auth', authRoutes);
app.use('/services', serviceRoutes);
app.use('/patients', patientRoutes);
app.use('/payments', paymentRoutes);
app.use('/appointments', appointmentRoutes);
app.use('/reports', reportRoutes);
app.use('/roles', roleRoutes);
app.use('/lab', labRoutes);
app.use('/record', recordRoutes);
app.use('/case-reviews', caseReviewRoutes);
app.use('/certificates', certificateRoutes);
app.use('/intake', intakeRoutes);
app.use('/billing', billingRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/', appointmentUtilsRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("❌ GLOBAL ERROR CAUGHT:");
  console.error("- Message:", err.message);
  console.error("- Code:", err.code);
  console.error("- Status:", err.status || err.statusCode);
  console.error("- Method:", req.method);
  console.error("- URL:", req.originalUrl);
  if (err.stack) console.error("- Stack:", err.stack);
  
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

AppDataSource.initialize()
  .then(async () => {
    console.log('✅ Database connected successfully');
    await seedRoles();
    await seedUsers();
    await seedCardServices();

    server.listen(PORT, HOST, () => {
      console.log(`🚀 Server running on http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ DB connection error:', err);
  });
