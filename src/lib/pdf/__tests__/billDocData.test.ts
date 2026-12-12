/** @jest-environment node */
import { invoiceDataFor } from "../billDocData";
import type { BillRow } from "@/server/services/billingReads";
import type { CompanyInfo } from "@/lib/company";

// An older job whose `date` was stored as UTC midnight: in New York that is
// 8 PM the evening before, so the service date must come from startTime.
test("service date follows the job's start, not a UTC-midnight date", () => {
  const bill = {
    invoiceNo: 24,
    createdAt: "2026-08-27T00:39:57.534Z",
    task: {
      date: "2026-08-24T00:00:00.000Z",
      startTime: "2026-08-24T08:50:00.000Z",
      serviceName: "Maintenance",
      poolAddress: "1 Main St",
      client: { name: "A", address: null, phone: null, email: null },
    },
  } as unknown as BillRow;

  const data = invoiceDataFor(bill, {} as CompanyInfo, "America/New_York");
  expect(data.jobDate).toBe("Aug 24, 2026");
  expect(data.issuedAt).toBe("Aug 26, 2026");
});
