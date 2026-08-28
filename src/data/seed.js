// Seeded demo payments data including exact-match, fuzzy-match and unmatched examples
export const payments = [
  {
    id: 'P-0001',
    customer: 'Acme Corporation',
    amount: 1250.00,
    date: '2026-08-20',
    suggestedInvoice: 'INV-1001',
    matchConfidence: 100,
    status: 'Matched',
    daysOutstanding: 8,
    candidates: [
      { invoice: 'INV-1001', amount: 1250.00, daysOutstanding: 8 }
    ]
  },
  {
    id: 'P-0002',
    customer: 'Beta Traders',
    amount: 430.50,
    date: '2026-08-18',
    suggestedInvoice: 'INV-1003',
    matchConfidence: 72,
    status: 'Suggested',
    daysOutstanding: 10,
    candidates: [
      { invoice: 'INV-1003', amount: 430.50, daysOutstanding: 10 },
      { invoice: 'INV-0999', amount: 430.50, daysOutstanding: 45 }
    ]
  },
  {
    id: 'P-0003',
    customer: 'Gamma LLC',
    amount: 980.00,
    date: '2026-08-10',
    suggestedInvoice: 'INV-1005',
    matchConfidence: 55,
    status: 'Fuzzy',
    daysOutstanding: 18,
    candidates: [
      { invoice: 'INV-1005', amount: 980.00, daysOutstanding: 18 },
      { invoice: 'INV-1004', amount: 980.00, daysOutstanding: 20 }
    ]
  },
  {
    id: 'P-0004',
    customer: 'Delta Services',
    amount: 2100.00,
    date: '2026-08-01',
    suggestedInvoice: null,
    matchConfidence: 0,
    status: 'Unmatched',
    daysOutstanding: 27,
    candidates: []
  },
  {
    id: 'P-0005',
    customer: 'Enterprise Co',
    amount: 150.00,
    date: '2026-08-22',
    suggestedInvoice: 'INV-1010',
    matchConfidence: 95,
    status: 'Suggested',
    daysOutstanding: 6,
    candidates: [
      { invoice: 'INV-1010', amount: 150.00, daysOutstanding: 6 }
    ]
  },
  {
    id: 'P-0006',
    customer: 'Retail Partners',
    amount: 77.25,
    date: '2026-08-21',
    suggestedInvoice: null,
    matchConfidence: 0,
    status: 'Unmatched',
    daysOutstanding: 7,
    candidates: []
  },
  {
    id: 'P-0007',
    customer: 'Acme Corporation',
    amount: 500.00,
    date: '2026-07-30',
    suggestedInvoice: 'INV-0980',
    matchConfidence: 88,
    status: 'Suggested',
    daysOutstanding: 29,
    candidates: [
      { invoice: 'INV-0980', amount: 500.00, daysOutstanding: 29 }
    ]
  },
  {
    id: 'P-0008',
    customer: 'NewCo',
    amount: 3000.00,
    date: '2026-08-05',
    suggestedInvoice: 'INV-1008',
    matchConfidence: 60,
    status: 'Fuzzy',
    daysOutstanding: 23,
    candidates: [
      { invoice: 'INV-1008', amount: 3000.00, daysOutstanding: 23 }
    ]
  }
]
