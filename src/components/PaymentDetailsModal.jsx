import React, { useState, useMemo } from 'react'

export default function PaymentDetailsModal({payment, onClose, onPostMatch, onReviewUpdate}){
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState(null)
  const [aiError, setAiError] = useState(null)

  // reviewState: null | 'Ready to Post' | 'Rejected' | 'Manual Review'
  const [reviewState, setReviewState] = useState(null)
  const [selectedInvoice, setSelectedInvoice] = useState(payment.suggestedInvoice || null)

  const showAiAssistant = payment.status === 'Suggested' || payment.status === 'Unmatched'

  const runAi = async () => {
    setAiError(null)
    setAiResult(null)
    setAiLoading(true)
    try{
      const resp = await fetch('/api/ai-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payment, candidateInvoices: payment.candidates || [] })
      })
      const data = await resp.json()
      if(!resp.ok){
        setAiError(data.error || 'AI service error')
      } else {
        setAiResult(data)
        // if AI suggests an invoice, pre-select it
        if(data.recommendedInvoice){
          setSelectedInvoice(data.recommendedInvoice)
        }
      }
    }catch(e){
      setAiError(String(e))
    }finally{
      setAiLoading(false)
    }
  }

  const candidates = payment.candidates || []

  const amountDifference = useMemo(()=>{
    if(!selectedInvoice) return null
    const inv = candidates.find(c=>c.invoice === selectedInvoice)
    if(!inv) return null
    return (inv.amount - payment.amount)
  }, [selectedInvoice, candidates, payment.amount])

  const handleKeep = ()=>{
    setReviewState('Kept')
    if(onReviewUpdate) onReviewUpdate(payment.payment_id || payment.id, 'Kept', selectedInvoice)
  }
  const handleReject = ()=>{
    setReviewState('Rejected')
    setSelectedInvoice(null)
    if(onReviewUpdate) onReviewUpdate(payment.payment_id || payment.id, 'Rejected', null)
  }
  const handleManual = ()=>{
    setReviewState('Manual Review')
    if(onReviewUpdate) onReviewUpdate(payment.payment_id || payment.id, 'Manual Review', selectedInvoice)
  }

  // Preserve original Post Match behavior: always call onPostMatch when clicked
  // (do not gate based on reviewState) and pass selected invoice if available.
  const handlePost = () => {
    if(onPostMatch) onPostMatch(payment.payment_id || payment.id, selectedInvoice)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="workbench-header-title">Payment Review Workbench</div>
            <div className="workbench-header-sub">Payment {payment.payment_id || payment.id}</div>
          </div>
          <div style={{display:'flex', alignItems:'center', gap:12}}>
            <div>
              <span className={`status-badge ${payment.status==='Matched' ? 'status-matched' : payment.status==='Suggested' ? 'status-suggested' : payment.status==='Manual Review' ? 'status-manual' : 'status-unmatched'}`}>
                {payment.status.toUpperCase()}
              </span>
            </div>
            <button className="close-btn" onClick={onClose}>×</button>
          </div>
        </div>
        <div className="modal-body">
          <section>
            <h4>Payment Summary</h4>
            <div className="summary-grid">
              <div className="summary-card">
                <div className="summary-label">Customer</div>
                <div className="summary-value">{payment.customer}</div>
              </div>
              <div className="summary-card">
                <div className="summary-label">Payment Amount</div>
                <div className="summary-value">${payment.amount.toFixed(2)}</div>
              </div>
              <div className="summary-card">
                <div className="summary-label">Payment Date</div>
                <div className="summary-value">{payment.date}</div>
              </div>
              <div className="summary-card">
                <div className="summary-label">Status</div>
                <div className="summary-value">{payment.status}</div>
              </div>
            </div>
          </section>

          <section>
            <h4>Match Recommendation</h4>
            <div className="recommendation">
              <div className="rec-left">
                <div className="summary-label">Suggested Invoice</div>
                <div className="summary-value">{payment.suggestedInvoice || '-'}</div>
                <div style={{height:8}} />
                <div className="summary-label">Amount Difference</div>
                <div className="summary-value">{payment.suggestedInvoice ? `$${(payment.candidates?.find(c=>c.invoice===payment.suggestedInvoice)?.amount - payment.amount).toFixed(2)}` : '-'}</div>
              </div>
              <div className="rec-right">
                <div className="rec-small">Match Confidence</div>
                <div className="rec-confidence">{payment.matchConfidence}%</div>
                <div className="rec-small">{payment.matchConfidence >= 90 ? 'High confidence' : payment.matchConfidence >= 60 ? 'Medium confidence' : 'Low confidence'}</div>
              </div>
            </div>
          </section>

          <section>
            <h4>Candidate Invoices</h4>
            {candidates.length ? (
              <table className="candidates-table">
                <thead><tr><th></th><th>Invoice</th><th>Amount</th><th>Days Outstanding</th></tr></thead>
                <tbody>
                  {candidates.map(c=>(
                    <tr key={c.invoice} className={selectedInvoice === c.invoice ? 'selected-row' : ''} onClick={()=>setSelectedInvoice(c.invoice)} style={{cursor:'pointer'}}>
                      <td>{selectedInvoice === c.invoice ? '✓' : ''}</td>
                      <td>{c.invoice}</td>
                      <td>${c.amount.toFixed(2)}</td>
                      <td>{c.daysOutstanding}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div>No candidate invoices</div>}
            {selectedInvoice && (
              <div style={{marginTop:8}}><strong>Selected:</strong> {selectedInvoice} <em>Amount diff:</em> ${amountDifference?.toFixed(2)}</div>
            )}
          </section>

          <div style={{display:'flex', justifyContent:'space-between', gap:8, marginTop:12}}>
            <div style={{display:'flex', gap:8}}>
              {showAiAssistant && (
                <button onClick={runAi} disabled={aiLoading} className="kpi-card">
                  {aiLoading ? 'Analyzing...' : 'AI Match Assistant'}
                </button>
              )}
            </div>
            <div className="workbench-actions">
              <button onClick={handleKeep} className="btn btn-primary">Keep Match</button>
              <button onClick={handleManual} className="btn btn-secondary">Manual Review</button>
              <button onClick={handleReject} className="btn btn-danger">Reject Match</button>
              <div style={{flex:1}} />
              <button onClick={handlePost} disabled={!payment.suggestedInvoice} className="btn btn-post">Post Match</button>
            </div>
          </div>

          {aiError && <div style={{marginTop:12, color:'crimson'}}>AI Error: {aiError}</div>}
          {aiResult && (
            <div style={{marginTop:12, padding:12, background:'#fbfdff', borderRadius:6}}>
              <strong>AI Recommendation:</strong> {aiResult.recommendedInvoice || 'Manual Review Recommended'}<br/>
              <strong>Decision:</strong> {aiResult.decision}<br/>
              <strong>Confidence:</strong> {aiResult.confidence ?? '-'}%<br/>
              <div style={{marginTop:8}}><strong>Explanation:</strong><div>{aiResult.explanation}</div></div>
              {aiResult.reasons && aiResult.reasons.length > 0 && (
                <div style={{marginTop:8}}>
                  <strong>Reasons:</strong>
                  <ul>
                    {aiResult.reasons.map((r,i)=>(<li key={i}>{r}</li>))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
