import express from 'express';
import { createServer } from 'http';
import dotenv from 'dotenv';
import cors from 'cors';
import { AppDataSource } from './config/data_source';
import { seedRoles } from './seed/roleSeeder';
import { seedUsers } from './seed/userSeeder';
// import { seedCardServices } from './seed/cardServiceSeeder';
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
import { initSocketServer } from './sockets/notificationHandler';
dotenv.config();

const app = express();
const server = createServer(app);

// Initialize WebSockets
initSocketServer(server);


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the uploads directory
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads', 'medical_records')));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads', 'lab-results')));

// Routes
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
// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

const PORT = process.env.PORT || 9000;

AppDataSource.initialize()
  .then(async () => {
    console.log('✅ Database connected successfully');
    // await seedRoles();
    // await seedUsers();
    // await seedCardServices();


    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ DB connection error:', err);
  });
