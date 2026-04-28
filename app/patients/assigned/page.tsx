"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AssignedPatientsRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/patients");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="max-w-xl rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Assigned Patients</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          This route requires a doctor ID in the URL. Use the "My Patients" button on the Patients page, or open <code className="rounded bg-slate-100 px-1 py-0.5">/patients/assigned/[doctorId]</code>.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/patients"
            className="inline-flex rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Go to Patients
          </Link>
        </div>
      </div>
    </div>
  );
}
