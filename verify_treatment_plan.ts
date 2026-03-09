import { AppDataSource } from "./src/config/data_source";
import { User } from "./src/models/User";
import { Patient } from "./src/models/Patient";
import { MedicalRecord } from "./src/models/MedicalRecord";
import { RequestedService } from "./src/models/RequestedService";
import { LabResult } from "./src/models/Labresult";
import { Service } from "./src/models/Service";

async function runTest() {
    try {
        console.log("Initializing database connection...");
        await AppDataSource.initialize();
        console.log("Database connected!");

        const userRepo = AppDataSource.getRepository(User);
        const patientRepo = AppDataSource.getRepository(Patient);
        const serviceRepo = AppDataSource.getRepository(Service);
        const medicalRepo = AppDataSource.getRepository(MedicalRecord);
        const requestedServiceRepo = AppDataSource.getRepository(RequestedService);
        const labResultRepo = AppDataSource.getRepository(LabResult);

        // Get an admin/doctor
        const doctor = await userRepo.findOne({ where: { email: "admin@clinic.com" } });
        if (!doctor) {
            console.log("Doctor not found. Please seed the database first.");
            process.exit(1);
        }

        // Get a patient or create a dummy one
        let patient = await patientRepo.findOne({ where: {} });
        if (!patient) {
            patient = patientRepo.create({
                firstName: "Test",
                lastName: "Patient",
                gender: "Male",
                age: 30,
                phoneNumber: "1234567890",
                cardNumber: "TEST-001"
            });
            await patientRepo.save(patient);
            console.log("Created test patient.");
        }

        // Ensure we have some services
        let services = await serviceRepo.find();
        if (services.length === 0) {
            const insertResult = await AppDataSource.createQueryBuilder()
                .insert()
                .into(Service)
                .values([
                    { name: 'Consultation', price: 50 },
                    { name: 'X-Ray', price: 100 },
                    { name: 'Blood Test', price: 75 }
                ])
                .execute();
            console.log("Inserted test services.");
            services = await serviceRepo.find();
        }

        const testService = services.find(s => s.name === 'X-Ray') || services[0];
        const testAdminService = services.find(s => s.name === 'Consultation') || services[1]; // Should not trigger lab

        console.log("--- Creating Medical Record with Treatment Plan ---");
        const treatmentPlan: any[] = [
            { plannedProcedure: "X-Ray needed", serviceId: testService.id, estimatedCost: testService.price, priority: "High" },
        ];

        // Simulate creation logic from controller
        const plannedRequestedServices = treatmentPlan.map(item => requestedServiceRepo.create({
            patient,
            baseService: testService,
            status: "Pending",
            payment_status: "Pending",
            paid_balance: 0,
            due_balance: Number(testService.price),
            discount: 0,
            urgency: "Routine",
        }));

        await requestedServiceRepo.save(plannedRequestedServices);

        const record = medicalRepo.create({
            patient,
            doctor,
            services: plannedRequestedServices,
            description: "Test record with future treatment plan",
            treatmentPlan: treatmentPlan
        });

        const savedRecord = await medicalRepo.save(record);
        console.log(`Created Medical Record ID: ${savedRecord.id}`);

        // Simulate lab creation
        const labRequests = plannedRequestedServices
            .filter(rs => !["Card Renewal", "Patient Card"].includes(rs.baseService.name || ""))
            .map(rs => labResultRepo.create({
                medicalRecord: savedRecord,
                patient: patient,
                testName: rs.baseService.name,
                result: "Pending",
                laboratoryName: "Pending"
            }));

        if (labRequests.length > 0) {
            await labResultRepo.save(labRequests);
            console.log(`Created ${labRequests.length} Lab Requests.`);
        }

        console.log("\n--- Verification ---");
        const verifiedRequestedServices = await requestedServiceRepo.find({ where: { patient: { id: patient.id } } });
        console.log(`Requested Services Count: ${verifiedRequestedServices.length} (Expected >= 1)`);

        const pendingPayments = verifiedRequestedServices.filter(rs => rs.payment_status === "Pending");
        console.log(`Pending Payments Count: ${pendingPayments.length}`);

        const verifiedLabResults = await labResultRepo.find({ where: { medicalRecord: { id: savedRecord.id } } });
        console.log(`Lab Results for Record Count: ${verifiedLabResults.length} (Expected 1 for X-Ray)`);

        console.log("✅ Diagnostic test completed successfully.");

    } catch (error) {
        console.error("Test execution failed:", error);
    } finally {
        await AppDataSource.destroy();
        process.exit();
    }
}

runTest();
