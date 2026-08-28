import React, { useState, useMemo } from 'react'
import PaymentDetailsModal from './PaymentDetailsModal'

export default function PaymentsTable({payments, onUpdatePayment, onReviewUpdate}){
  const [selected, setSelected] = useState(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const filtered = useMemo(()=>{
    const q = (query || '').toLowerCase().trim()
    return payments.filter(p => {
      // search filter
      if(q){
        const inId = String(p.id || p.payment_id || '').toLowerCase().includes(q)
        const inCust = String(p.customer || '').toLowerCase().includes(q)
        if(!inId && !inCust) return false
      }
      // status filter
      if(statusFilter && statusFilter !== 'All'){
        if(statusFilter === 'Matched') return p.status === 'Matched'
        if(statusFilter === 'Review') return (p.status === 'Suggested' || p.status === 'Fuzzy' || (p.status !== 'Matched' && p.status !== 'Unmatched'))
        if(statusFilter === 'Unmatched') return p.status === 'Unmatched'
      }
      return true
    })
  }, [payments, query, statusFilter])

  function renderBadge(status){
    const s = status || ''
    if(s === 'Matched') return <span className="table-badge badge-matched">MATCHED</span>
    if(s === 'Unmatched') return <span className="table-badge badge-unmatched">UNMATCHED</span>
    // Suggested/Fuzzy or others => REVIEW
    return <span className="table-badge badge-review">REVIEW</span>
  }

  return (
    <div className="payments-table-wrapper">

      <div className="payments-controls">
        <input className="payments-search" placeholder="Search payment or customer..." value={query} onChange={e=>setQuery(e.target.value)} />
        <select className="payments-filter" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          <option value="All">All statuses</option>
          <option value="Matched">Matched</option>
          <option value="Review">Review</option>
          <option value="Unmatched">Unmatched</option>
        </select>
      </div>

      <div className="payments-card">
        <table className="payments-table">
          <thead>
            <tr>
              <th>Payment ID</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Suggested Invoice</th>
              <th>Match Confidence</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} className="payment-row" onClick={()=>setSelected(p)}>
                <td>{p.id}</td>
                <td>{p.customer}</td>
                <td>${p.amount.toFixed(2)}</td>
                <td>{p.date}</td>
                <td>{p.suggestedInvoice || '-'}</td>
                <td>{p.matchConfidence}%</td>
                <td>
                  <div style={{display:'flex', gap:8, alignItems:'center'}}>
                    {renderBadge(p.status)}
                    {p.reviewState && (<div style={{color:'#6b7280', fontSize:12}}>· {p.reviewState}</div>)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <PaymentDetailsModal payment={selected} onClose={()=>setSelected(null)} onPostMatch={(paymentId, invoiceId)=>{ if(onUpdatePayment) onUpdatePayment(paymentId, invoiceId); setSelected(null) }} onReviewUpdate={(paymentId, state, invoiceId)=>{ if(onReviewUpdate) onReviewUpdate(paymentId, state, invoiceId) }} />
      )}
    </div>
  )
}
