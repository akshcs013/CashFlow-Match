import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import bodyParser from 'body-parser'
import OpenAI from 'openai'

dotenv.config()

const app = express()
const port = process.env.PORT || 3001

app.use(cors())
app.use(bodyParser.json())

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
let client = null
if(OPENAI_API_KEY){
  client = new OpenAI({ apiKey: OPENAI_API_KEY })
} else {
  console.warn('OPENAI_API_KEY not set; /api/ai-match will return 503 until configured')
}

function safeParseJSON(text){
  try{ return JSON.parse(text) }catch(e){ return null }
}

app.post('/api/ai-match', async (req, res) => {
  if(!client){
    return res.status(503).json({ error: 'OPENAI_API_KEY not configured on server' })
  }

  const { payment, candidateInvoices } = req.body || {}
  if(!payment) return res.status(400).json({ error: 'payment required' })
  if(!Array.isArray(candidateInvoices)) return res.status(400).json({ error: 'candidateInvoices required' })

  const candidateListText = candidateInvoices.map(c => `- ${c.invoice || c.invoice_id} | amount: ${c.amount} | daysOutstanding: ${c.daysOutstanding ?? c.days_outstanding ?? '-'} | customer: ${c.customer ?? '-'}${c.due ? ` | due: ${c.due}` : ''}`).join('\n')

  const prompt = `You are an assistant that helps reconcile customer payments to open invoices.\n\nPayment:\n- id: ${payment.payment_id || payment.id}\n- customer: ${payment.customer}\n- amount: ${payment.amount}\n- date: ${payment.date}\n\nCandidate invoices:\n${candidateListText}\n\nTask:\nAnalyze the payment versus each candidate invoice. Consider customer name similarity (normalize variations like "Corp" vs "Corporation"), amount similarity, and date proximity. You MUST NOT invent invoice IDs; if you recommend an invoice it must be one of the candidate invoice IDs.\n\nReturn a JSON object ONLY (no other text) with the following keys:\n{\n  "recommendedInvoice": null or a candidate invoice id string,\n  "confidence": a number between 0 and 100,\n  "decision": either "Recommended" or "Manual Review",\n  "explanation": a short string summary,\n  "reasons": an array of strings describing the main reasons\n}\n\nIf none of the candidates are sufficiently reliable, set recommendedInvoice to null and decision to "Manual Review". Keep responses concise.`

  try{
    const response = await client.responses.create({
      model: 'gpt-3.5-turbo',
      input: prompt,
      temperature: 0.0,
      max_output_tokens: 500
    })

    const output = response.output && response.output[0] && response.output[0].content && response.output[0].content.find(c=>c.type==='output_text')
    const text = output ? output.text : (response.output_text || '')

    const parsed = safeParseJSON(text.trim())
    if(!parsed || !('recommendedInvoice' in parsed)){
      return res.json({ recommendedInvoice: null, confidence: 0, decision: 'Manual Review', explanation: 'Could not parse model output', reasons: [] })
    }

    const candidateIds = candidateInvoices.map(c=>c.invoice || c.invoice_id)
    if(parsed.recommendedInvoice && !candidateIds.includes(parsed.recommendedInvoice)){
      parsed.recommendedInvoice = null
      parsed.decision = 'Manual Review'
      parsed.confidence = parsed.confidence ? parsed.confidence : 0
      parsed.reasons = parsed.reasons || []
      parsed.reasons.push('Model attempted to recommend an invoice not in candidate list; downgraded to Manual Review')
    }

    return res.json(parsed)
  }catch(err){
    console.error('AI match error', err.message || err)
    return res.status(500).json({ error: 'AI match error', details: err.message || String(err) })
  }
})

app.listen(port, ()=>{
  console.log(`AI match server listening on port ${port}`)
})
