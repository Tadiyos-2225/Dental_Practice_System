const API_BASE = 'http://192.168.0.199:9000';

async function runTest() {
    try {
        console.log("Authenticating as Admin...");
        const loginRes = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@clinic.com', password: 'Admin123!' })
        });
        const loginData = await loginRes.json();
        const token = loginData.token;
        const doctorId = loginData.user.id;
        console.log("Authenticated successfully.");

        console.log("Fetching patients and services...");
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        let patientsRes = await fetch(`${API_BASE}/patients`, { headers }).then(r => r.json());
        let patient = patientsRes.find((p: any) => p.firstName === "Test" && p.lastName === "Patient");
        if (!patient && patientsRes.length > 0) patient = patientsRes[0];

        if (!patient) {
            console.log("No patient found, creating one...");
            const newPatientRes = await fetch(`${API_BASE}/patients`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    firstName: "Test",
                    lastName: "Patient",
                    gender: "Male",
                    age: 30,
                    phoneNumber: "1234567890",
                    cardNumber: "TEST-002"
                })
            });
            patient = await newPatientRes.json();
        }

        let servicesRes = await fetch(`${API_BASE}/services`, { headers }).then(r => r.json());
        let services = servicesRes;

        let testService = services.find((s: any) => s.name === 'X-Ray');
        if (!testService) {
            console.log("Creating X-Ray service...");
            const sRes = await fetch(`${API_BASE}/services`, { method: 'POST', headers, body: JSON.stringify({ name: 'X-Ray', price: 100 }) });
            testService = await sRes.json();
            if (testService.service) testService = testService.service;
        }

        console.log(`Using service: ${testService.name} (ID: ${testService.id})`);

        console.log("Submitting Medical Record with Treatment Plan...");

        const payload = {
            patientId: patient.id,
            doctorId: doctorId,
            description: "Test record with future treatment plan",
            treatmentPlan: [
                {
                    plannedProcedure: testService.name,
                    serviceId: testService.id,
                    estimatedCost: testService.price,
                    priority: "High"
                }
            ],
            serviceIds: [],
            discounts: {},
            urgency: "Routine",
            toothData: {},
            medications: []
        };

        const recordRes = await fetch(`${API_BASE}/record`, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload)
        });
        const recordData = await recordRes.json();

        if (recordData.success) {
            console.log("✅ Medical Record created successfully!");
        } else {
            console.error("❌ Failed to create Medical Record:", recordData);
            return;
        }

        console.log("Verifying Requested Services on Record...");
        const specificRecordRes = await fetch(`${API_BASE}/record/${recordData.record.id}`, { headers }).then(r => r.json());
        const createdRecord = specificRecordRes.record || specificRecordRes;

        if (createdRecord) {
            console.log(`Requested Services Count on Record: ${createdRecord.services?.length || 0} (Expected >= 1)`);
            const pendingPayments = createdRecord.services?.filter((rs: any) => rs.payment_status === "Pending");
            console.log(`Pending Payments Count: ${pendingPayments?.length || 0}`);
        } else {
            console.log("Record not found via GET /record/:id.");
        }

        console.log("Verifying Lab Results...");
        const labRes = await fetch(`${API_BASE}/lab/record/${recordData.record.id}`, { headers }).then(r => r.json());
        console.log(`Lab Results Count: ${labRes.length} (Expected 1 for X-Ray)`);

        console.log("✅ End to end API test completed.");
    } catch (error: any) {
        console.error("Test execution failed:", error);
    }
}

runTest();
