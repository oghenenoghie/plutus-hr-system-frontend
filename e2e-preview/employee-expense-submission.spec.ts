import { expect, test } from "@playwright/test";

test("an employee can submit an expense claim with a receipt and payment method", async ({ context, page }) => {
  const writes: Record<string, unknown>[] = [];
  const expenses: Record<string, unknown>[] = [];

  await context.addInitScript(() => {
    window.localStorage.setItem("plutus.access_token", "expense-e2e-access");
    window.localStorage.setItem("plutus.refresh_token", "expense-e2e-refresh");
  });

  await context.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^.*\/api\/v1/, "");
    const json = (status: number, body: unknown) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (path === "/auth/me") {
      return json(200, {
        account_id: "account-employee",
        org_id: "org-expense",
        role: "employee",
        org_name: "Expense Test Organisation",
        mfa_enabled: false,
        country_code: "NG",
        country_name: "Nigeria",
        currency: "NGN",
      });
    }
    if (path === "/employees/me") {
      return json(200, {
        id: "employee-expense",
        org_id: "org-expense",
        account_id: "account-employee",
        employee_number: "EMP-EXP-001",
        full_name: "Expense Test Employee",
        state_of_residence: "Lagos",
        employment_type: "permanent",
        lifecycle_state: "active",
        lifecycle_stage: "active",
        date_of_joining: "2025-01-01",
        contract_end_date: null,
        job_title: "Analyst",
        photo_url: null,
        photo_thumbnail_url: null,
        manager_id: null,
        department_id: null,
        branch_id: null,
        job_grade_id: null,
        shift_id: null,
        tin: null,
        basic_minor: 30000000,
        housing_minor: 10000000,
        transport_minor: 5000000,
        other_earnings_minor: 0,
        annual_rent_paid_minor: null,
        pay_frequency: "monthly",
        annual_leave_entitlement_days: 20,
        salary_masked: false,
        created_at: "2025-01-01T00:00:00Z",
      });
    }
    if (path === "/expenses/me") {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        writes.push(body);
        const expense = {
          id: "expense-1",
          employee_id: "employee-expense",
          ...body,
          status: "pending",
          created_at: "2026-11-29T00:00:00Z",
          decided_at: null,
          reimbursed_at: null,
        };
        expenses.push(expense);
        return json(201, expense);
      }
      return json(200, expenses);
    }
    if (route.request().method() === "GET") return json(200, []);
    return json(404, { detail: "not mocked" });
  });

  await page.goto("/me");
  await page.getByLabel("Category").fill("Travel");
  await page.getByLabel("Description").fill("Taxi to client meeting");
  await page.locator("#expense-amount").fill("75.50");
  await page.getByLabel("Expense date").fill("2026-11-28");
  await page.getByLabel("Receipt URL (optional)").fill("https://receipts.example.test/taxi.jpg");
  await page.getByLabel("Payment method").selectOption("direct_payment");
  await page.getByRole("button", { name: "Submit Expense Claim" }).click();

  await expect(page.getByText("Expense claim submitted for approval.")).toBeVisible();
  await expect(page.getByText("Travel")).toBeVisible();
  expect(writes).toHaveLength(1);
  expect(writes[0]).toMatchObject({
    category: "Travel",
    description: "Taxi to client meeting",
    amount_minor: 7550,
    expense_date: "2026-11-28",
    receipt_url: "https://receipts.example.test/taxi.jpg",
    payment_method: "direct_payment",
  });
});
