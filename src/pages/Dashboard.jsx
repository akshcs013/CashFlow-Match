import React, { useState, useEffect } from 'react'
import KpiCard from '../components/KpiCard'
import PaymentsTable from '../components/PaymentsTable'
import { payments as seedPayments } from '../data/seed'

// simple CSV parser (no external libs) - handles basic CSVs without quoted commas
function parseCSV(text){
  const lines = text.trim().split(/\r?\n/)
  if(lines.length === 0) return []
  const headers = lines[0].split(',').map(h=>h.trim())
  return lines.slice(1).map(line=>{
    const values = line.split(',').map(v=>v.trim())
    const obj = {}
    headers.forEach((h,i)=>{ obj[h] = values[i] ?? '' })
    return obj
  })
}

function normalizeName(name){
  if(!name) return ''
  let s = name.toLowerCase()
  s = s.replace(/[.,]/g,'')
  s = s.replace(/\bco\b/g,'company')
  s = s.replace(/\bcorp\b/g,'corporation')
  s = s.replace(/\bltd\b/g,'limited')
  s = s.replace(/\binc\b/g,'incorporated')
  s = s.replace(/\s+/g,' ').trim()
  return s
}

function daysBetween(dateString){
  const now = new Date()
  const d = new Date(dateString)
  const diff = Math.floor((now - d) / (1000*60*60*24))
  return diff
}

export default function Dashboard(){
  const [payments, setPayments] = useState(seedPayments)
  const [invoicesState, setInvoicesState] = useState([])

  useEffect(()=>{
    // load CSVs and compute matches
    async function loadAndMatch(){
      try{
        const payResp = await fetch(new URL('../data/payment.csv', import.meta.url).href)
        const invResp = await fetch(new URL('../data/open_invoices.csv', import.meta.url).href)
        if(!payResp.ok || !invResp.ok){
          console.warn('CSV fetch failed, keeping seed data')
          return
        }
        const payText = await payResp.text()
        const invText = await invResp.text()

        const paymentsRaw = parseCSV(payText) // fields: payment_id,customer,amount,date
        const invoicesRaw = parseCSV(invText) // fields: invoice_id,customer,amount,due

        // prepare invoices with remaining amounts to avoid double-matching
        const invoices = invoicesRaw.map(inv=>({
          invoice_id: inv.invoice_id,
          customer: inv.customer,
          normCustomer: normalizeName(inv.customer),
          amount: parseFloat(inv.amount),
          remaining: parseFloat(inv.amount),
          due: inv.due
        }))

        // use a working copy so we can mutate remaining during initial mapping
        const invoicesCopy = invoices.map(i=>({...i}))

        const mapped = paymentsRaw.map(p=>{
          const pid = p.payment_id || p.id
          const amount = parseFloat((p.amount||0).toString())
          const date = p.date
          const normCust = normalizeName(p.customer)

          // helper to create payment record
          const makeRecord = (chosenInv, status, confidence, candidatesList=[])=>{
            if(chosenInv){
              // allocate from remaining
              chosenInv.remaining = Math.max(0, chosenInv.remaining - amount)
            }
            return {
              id: pid,
              payment_id: pid,
              customer: p.customer,
              amount,
              date,
              suggestedInvoice: chosenInv ? chosenInv.invoice_id : null,
              matchConfidence: confidence,
              status,
              daysOutstanding: daysBetween(date),
              candidates: candidatesList
            }
          }

          // exact match: same normalized customer and invoice has enough remaining
          const exactCandidates = invoicesCopy.filter(inv => inv.normCustomer === normCust && inv.remaining >= amount && Math.abs(inv.amount - amount) < 0.0001)
          if(exactCandidates.length){
            const chosen = exactCandidates[0]
            return makeRecord(chosen, 'Matched', 100, exactCandidates.map(c=>({invoice: c.invoice_id, amount: c.amount, daysOutstanding: daysBetween(c.due)})))
          }

          // same customer but different amount (allow partials if remaining supports)
          const sameCust = invoicesCopy.filter(inv => inv.normCustomer === normCust && inv.remaining >= Math.min(amount, 0.01))
          if(sameCust.length){
            sameCust.sort((a,b)=> Math.abs(a.amount - amount) - Math.abs(b.amount - amount))
            const chosen = sameCust[0]
            const confidence = Math.max(50, Math.round(100 - Math.abs(chosen.amount - amount)/Math.max(1, amount) * 100))
            return makeRecord(chosen, 'Suggested', confidence, sameCust.map(c=>({invoice: c.invoice_id, amount: c.amount, daysOutstanding: daysBetween(c.due)})))
          }

          // fuzzy by name similarity (token overlap) and remaining
          function tokenOverlap(a,b){
            const as = a.split(' ')
            const bs = b.split(' ')
            const inter = as.filter(x=>bs.includes(x))
            return inter.length / Math.max(as.length, bs.length)
          }

          const nameSimilar = invoicesCopy.map(inv=>({inv, score: tokenOverlap(normCust, inv.normCustomer)})).filter(x=>x.score >= 0.5 && x.inv.remaining >= amount)
          if(nameSimilar.length){
            nameSimilar.sort((a,b)=>b.score - a.score)
            const chosen = nameSimilar[0].inv
            const confidence = Math.round(50 + (nameSimilar[0].score * 40))
            return makeRecord(chosen, 'Fuzzy', confidence, nameSimilar.map(x=>({invoice: x.inv.invoice_id, amount: x.inv.amount, daysOutstanding: daysBetween(x.inv.due)})))
          }

          // amount-only matches where invoice has remaining >= amount
          const amountMatches = invoicesCopy.filter(inv => Math.abs(inv.amount - amount) < 0.0001 && inv.remaining >= amount)
          if(amountMatches.length){
            const chosen = amountMatches[0]
            return makeRecord(chosen, 'Suggested', 40, amountMatches.map(c=>({invoice: c.invoice_id, amount: c.amount, daysOutstanding: daysBetween(c.due)})))
          }

          // unmatched
          return makeRecord(null, 'Unmatched', 0, [])
        })

        setInvoicesState(invoicesCopy)
        setPayments(mapped)
      }catch(err){
        console.error('Error loading CSVs', err)
      }
    }

    loadAndMatch()
  }, [])

  const total = payments.length
  const matched = payments.filter(p => p.status === 'Matched').length
  const cashApplicationRate = total ? Math.round((matched/total)*100) : 0
  const unappliedBacklog = payments.filter(p => p.status !== 'Matched').reduce((s,p)=>s + (p.amount||0),0)
  const avgDays = total ? Math.round(payments.reduce((s,p)=>s + (p.daysOutstanding||0),0)/total) : 0
  return (
    <div className="dashboard">
      <section className="kpi-row">
        <KpiCard title="Cash Application Rate" value={`${cashApplicationRate}%`} />
        <KpiCard title="DSO" value={`${avgDays} days`} />
        <KpiCard title="Unapplied Cash Backlog" value={`$${unappliedBacklog.toLocaleString()}`} />
      </section>

      <section className="payments-section">
           <div className="payments-section-header" style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12}}>
             <h2 style={{margin:0}}>Payment Matching Queue</h2>
             <div style={{color:'#6b7280'}}>{payments.length} payments</div>
           </div>
        <PaymentsTable
          payments={payments}
          onUpdatePayment={(paymentId, invoiceId)=>{
            // mark payment as posted/matched and decrement invoice remaining to prevent reuse
            setPayments(prev => prev.map(p=> p.payment_id === paymentId || p.id === paymentId ? {...p, status:'Matched', matchConfidence:100, suggestedInvoice: invoiceId || p.suggestedInvoice, reviewState: 'Posted'} : p))
            if(invoiceId){
              setInvoicesState(prevInv => prevInv.map(inv => {
                if(inv.invoice_id === invoiceId){
                  const payment = payments.find(p => p.payment_id === paymentId || p.id === paymentId)
                  const amt = payment ? payment.amount : 0
                  return {...inv, remaining: Math.max(0, (inv.remaining || inv.amount) - amt)}
                }
                return inv
              }))
            }
          }}
          onReviewUpdate={(paymentId, state, invoiceId)=>{
            // update review state for the payment while preserving matching data
            setPayments(prev => prev.map(p => {
              if(p.payment_id === paymentId || p.id === paymentId){
                const updated = {...p, reviewState: state}
                // if invoiceId provided, preserve it as selectedSuggestedInvoice (but do not change matching result)
                if(invoiceId) updated.selectedInvoice = invoiceId
                return updated
              }
              return p
            }))
          }}
        />
      </section>
    </div>
  )
}
