// Net pay = base + allowance − deductions. The register itself is live (`staff`
// via lib/db.js listStaff); this is the one shared payroll formula.
export const netOf = (e) => e.base + e.allowance - e.deductions;
