export type LoanProgress = {
  totalInstallments: number;
  paidInstallments: number;
  remainingInstallments: number;
  remainingBalance: number;
  totalPaid: number;
  principalPaid: number;
  interestPaid: number;
  remainingInterest: number;
};

/** Fixed-rate, monthly reducing-balance estimate. Final payment is capped at the balance due. */
export function calculateLoanProgress(principal: number, annualRate: number, emi: number, paid: number): LoanProgress {
  if (![principal, annualRate, emi, paid].every(Number.isFinite) || principal <= 0 || annualRate < 0 || emi <= 0 || !Number.isInteger(paid) || paid < 0) {
    throw new Error("Enter a positive loan amount and EMI, a non-negative interest rate, and a whole number of EMIs paid.");
  }
  const monthlyRate = annualRate / 1200;
  if (emi <= principal * monthlyRate) throw new Error("The EMI must cover more than the monthly interest to repay this loan.");
  let balance = principal;
  let installments = 0;
  let interestPaid = 0;
  let remainingInterest = 0;
  let totalPaid = 0;
  let remainingBalance = principal;
  while (balance > 0.0000001 && installments < 1200) {
    const interest = balance * monthlyRate;
    const payment = Math.min(emi, balance + interest);
    balance = Math.max(0, balance + interest - payment);
    installments++;
    if (installments <= paid) {
      interestPaid += interest;
      totalPaid += payment;
      remainingBalance = balance;
    } else remainingInterest += interest;
  }
  if (balance > 0.0000001) throw new Error("This repayment schedule exceeds 100 years. Check the loan amount, rate and EMI.");
  if (paid > installments) throw new Error(`This loan has only ${installments} estimated installments. Check the number already paid.`);
  return {
    totalInstallments: installments,
    paidInstallments: paid,
    remainingInstallments: installments - paid,
    remainingBalance: remainingBalance < 0.0000001 ? 0 : remainingBalance,
    totalPaid,
    principalPaid: principal - remainingBalance,
    interestPaid,
    remainingInterest
  };
}
