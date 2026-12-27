// Code, not the model, decides every status change. Both the LLM and demo mode produce an Understanding.
import type { Case, Lang, Reason } from './data'
export type U = { intent: string; yes?: boolean; no?: boolean; slots: Record<string,string>; reply?: string }
const L: Lang[] = ['English','Hindi','Hinglish','Tamil']
const T: Record<string,string[]> = {
 date: ['Which date should we deliver?','किस तारीख को डिलीवरी करें?','Kis date ko delivery karein?','எந்த தேதியில் டெலிவரி செய்யலாம்?'],
 slot: ['What time suits you?','कौन सा समय ठीक रहेगा?','Kaunsa time theek rahega?','எந்த நேரம் வசதி?'],
 address: ['Please send the full corrected address.','कृपया पूरा सही पता भेजें।','Poora sahi address bhejiye.','சரியான முழு முகவரியை அனுப்பவும்.'],
 landmark: ['Any nearby landmark?','पास का कोई लैंडमार्क?','Koi nearby landmark?','அருகிலுள்ள அடையாளம்?'],
 pincode: ['Please send the 6-digit pincode.','6 अंकों का पिनकोड भेजें।','6-digit pincode bhejiye.','6 இலக்க பின்கோடை அனுப்பவும்.'],
 why: ['May I know why? We can reschedule, or you can cancel.','क्या कारण बता सकते हैं? हम नया समय दे सकते हैं, या आप रद्द कर सकते हैं।','Reason bata sakte hain? Reschedule ho sakta hai, ya cancel.','காரணம் சொல்ல முடியுமா? வேறு நேரம் தரலாம், அல்லது ரத்து செய்யலாம்.'],
 cancel: ['Do you want to cancel this order? Reply YES or NO.','क्या आप ऑर्डर रद्द करना चाहते हैं? हाँ या नहीं लिखें।','Order cancel karna hai? YES ya NO likhiye.','ஆர்டரை ரத்து செய்யவா? ஆம் அல்லது இல்லை.'],
 confirm: ['Please confirm: {a}. Reply YES or NO.','पुष्टि करें: {a}। हाँ या नहीं?','Confirm kijiye: {a}. YES ya NO?','உறுதிப்படுத்தவும்: {a}. ஆம் அல்லது இல்லை?'],
 done: ['Your request is noted. Delivery is not confirmed yet.','आपका अनुरोध दर्ज है। डिलीवरी अभी पक्की नहीं है।','Request note ho gayi. Delivery abhi confirm nahi hai.','கோரிக்கை பதிவானது. டெலிவரி இன்னும் உறுதி இல்லை.'],
 closed: ['Understood. Your refusal is recorded.','ठीक है, आपका इनकार दर्ज कर लिया है।','Theek hai, refusal record ho gaya.','சரி, உங்கள் மறுப்பு பதிவானது.'],
 human: ['I am passing this chat to a human agent.','यह चैट हमारे एजेंट को दे रहा हूँ।','Yeh chat agent ko de raha hoon.','இந்த உரையாடலை ஊழியருக்கு மாற்றுகிறேன்.'],
 pay: ['I cannot verify payments, refunds or products here. An agent will help.','भुगतान, रिफ़ंड या प्रोडक्ट की जाँच एजेंट करेंगे।','Payment, refund ya product agent verify karenge.','பணம், திருப்பம் அல்லது பொருளை ஊழியர் சரிபார்ப்பார்.'],
 stop: ['We will stop messaging you.','हम आपको संदेश भेजना बंद कर देंगे।','Ab aapko message nahi bhejenge.','இனி செய்தி அனுப்ப மாட்டோம்.'],
 nocash: ['This order is prepaid. No cash is needed.','यह ऑर्डर प्रीपेड है, नकद की ज़रूरत नहीं।','Order prepaid hai, cash nahi chahiye.','இது prepaid ஆர்டர், பணம் தேவையில்லை.'],
 info: ['Order {awb}: delivery failed. COD due: ₹{cod}.','ऑर्डर {awb}: डिलीवरी नहीं हुई। COD: ₹{cod}।','Order {awb}: delivery fail hui. COD: ₹{cod}.','ஆர்டர் {awb}: டெலிவரி தோல்வி. COD: ₹{cod}.'],
 pending: ['Nothing is booked yet. Reply YES to request {a}, or send a correction.','अभी कुछ बुक नहीं हुआ है। {a} के लिए हाँ लिखें, या सुधार भेजें।','Abhi kuch book nahi hua. {a} ke liye YES likhiye, ya correction bhejiye.','இன்னும் பதிவாகவில்லை. {a} என்பதற்கு ஆம் எனவும், அல்லது திருத்தத்தை அனுப்பவும்.'],
 unclear: ['Sorry, I did not understand.','माफ़ कीजिए, समझ नहीं आया।','Sorry, samajh nahi aaya.','மன்னிக்கவும், புரியவில்லை.'],
}
const need: Record<Reason,string[]> = { CUSTOMER_NOT_REACHABLE: ['date','slot'], FUTURE_DELIVERY_REQUESTED: ['date','slot'], ADDRESS_ISSUE: ['address','landmark','pincode'], COD_NOT_READY: ['date','slot'], CUSTOMER_REFUSED: ['why'] }
export const say = (c: Case, k: string, a = '') => T[k][L.indexOf(c.lang)].replace('{a}', a).replace('{awb}', c.awb).replace('{cod}', String(c.cod))
export const day = (plus = 0) => new Date(Date.now() + 19800000 + plus * 864e5).toISOString().slice(0, 10) // IST, as the TMS uses
export const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s) && s >= day()
export const opener = (c: Case) => say(c, need[c.reason][0])
export const detectLang = (s: string, cur: Lang): Lang => /[\u0B80-\u0BFF]/.test(s) ? 'Tamil' : /[\u0900-\u097F]/.test(s) ? 'Hindi' : /\b(hai|nahi|kal|mera|chahiye|kab|karo|haan)\b/i.test(s) ? 'Hinglish' : /\b(the|my|is|please|can|want)\b/i.test(s) ? 'English' : cur

/** Demo mode: conservative pattern matching. Anything it cannot place is reported as not understood. */
export function demo(c: Case, raw: string): U {
  const s = raw.trim(), has = (r: RegExp) => r.test(s), slots: Record<string,string> = {}
  const waiting = need[c.reason].find(k => !c.slots[k]), question = has(/\?|^(what|where|when|why|how|who)\b/i)
  const iso = s.match(/\d{4}-\d{2}-\d{2}/)?.[0], notThen = has(/(can'?t|cannot|not)\s+(\w+\s+){0,2}(tomorrow|today)/i)
  if (iso) slots.date = iso
  else if (!notThen && has(/tomorrow|\bkal\b|कल|நாளை/i)) slots.date = day(1)
  const time = s.match(/morning|afternoon|evening|after \d{1,2}(\s?[ap]m)?|\d{1,2}\s?[ap]m|\d{1,2} baje|सुबह|शाम|காலை|மாலை/i)?.[0]
  if (time) slots.slot = time
  if (waiting === 'address' && /\d/.test(s) && s.length > 9 && !question) slots.address = s.replace(/\b\d{6}\b/, '').trim()
  if (waiting === 'landmark' && !question) slots.landmark = s
  const pin = s.match(/\b\d{6}\b/)?.[0]; if (pin && c.reason === 'ADDRESS_ISSUE') slots.pincode = pin
  const intent = has(/^stop\b|unsubscribe|\bstop\s+(\w+\s+)?(messag|call|contact|text|sms)|(don'?t|do not)\s+(message|msg|text|contact|call)\s+me(\s+(again|any ?more))?[\s.!]*$|(message|msg|call)\s+(mat|band)\s+(karo|kar|kijiye|bhejo|bhejiye)|mat\s+(message|msg|call)\s+kar|(संदेश|मैसेज|कॉल)\s+(बंद|मत)|நிறுத்து|(மெசேஜ்|செய்தி)\s+(அனுப்ப\s+)?வேண்டாம்/i) ? 'stop' : has(/human|real person|agent se|इंसान|ஊழியர்/i) ? 'human'
    : has(/pay online|online payment|prepaid|\bupi\b|paid|refund|wrong (product|item)|गलत सामान/i) ? 'pay'
    : has(/(do not|don'?t|mat|मत)\s+(\w+\s+)?cancel|cancel (mat|nahi)|रद्द (मत|न)/i) ? 'keep'
    : has(/cancel|don'?t want|nahi chahiye|रद्द|नहीं चाहिए|ரத்து|வேண்டாம்/i) ? 'refuse'
    : has(/address.*(wrong|incorrect|chang|galat)|(wrong|incorrect).*address|पता गलत|முகவரி தவறு/i) ? 'address'
    : has(/(no|don'?t have).*cash|cash nahi|पैसे नहीं|பணம் இல்லை/i) ? 'cod'
    : has(/where.*(order|parcel)|order.*(status|kahan|kaha\b)|track|how much|kab aayega|कहाँ|எங்கே/i) ? 'info'
    : slots.date || slots.slot ? 'reschedule' : 'other'
  return { intent, slots, yes: has(/^(yes|y|ok|okay|sure|haan( ji)?|ji haan|हाँ|हां|जी हाँ|ஆம்|சரி)([\s,]+(please|sir|confirm))?[\s.!]*$/i), no: has(/^(no|nahi|नहीं|இல்லை)[\s.!]*$/i) }
}

/** Never sends the same question twice in a row: a person takes over instead. */
export function step(c: Case, u: U, text: string): Partial<Case> & { reply: string } {
  const out = decide(c, u, text), last = [...c.msgs].reverse().find(m => m.from === 'ai')?.text
  if (u.intent !== 'info' && out.status !== 'Escalated' && out.reply === last) return { status: 'Escalated', paused: true, confirm: false, reply: say(c, 'human') }
  return out
}

function decide(c: Case, u: U, text: string): Partial<Case> & { reply: string } {
  const esc = (k: string) => ({ status: 'Escalated' as const, paused: true, confirm: false, reply: say(c, k) })
  if (['stop','human','pay'].includes(u.intent)) return esc(u.intent)
  if (u.intent === 'cod' && !c.cod) return { reply: say(c, 'nocash') }
  let { reason, confirm } = c, slots = { ...c.slots }
  const target = ({ address: 'ADDRESS_ISSUE', cod: 'COD_NOT_READY', refuse: 'CUSTOMER_REFUSED' } as Record<string,Reason>)[u.intent]
    || (u.intent === 'reschedule' && reason === 'CUSTOMER_REFUSED' ? 'FUTURE_DELIVERY_REQUESTED' as Reason : undefined)
  if (u.intent === 'refuse' && reason === 'CUSTOMER_REFUSED') return { confirm: true, slots: { cancel: 'yes' }, reply: say(c, 'cancel') }
  if (u.intent === 'keep') return { reason: 'FUTURE_DELIVERY_REQUESTED', confirm: false, slots: {}, status: 'Active', reply: say(c, 'date') }
  if (target && target !== reason) { reason = target; slots = {}; confirm = false }
  if (confirm && u.yes) {
    if (slots.cancel) return { status: 'Closed', confirm: false, reply: say(c, 'closed') }
    return { status: 'Requested', confirm: false, reply: say(c, 'done'), ...(reason === 'ADDRESS_ISSUE' ? { address: `${slots.address}, near ${slots.landmark}, ${slots.pincode}` } : {}) }
  }
  if (confirm && u.no) { slots = {}; confirm = false }
  if (reason === 'CUSTOMER_REFUSED') return u.intent === 'other' && c.reason === reason && text.length > 3 && !u.yes && !u.no && !text.includes('?') ? { ...esc('human'), slots: { why: text } } : { reason, slots, confirm, reply: u.reply || say(c, 'why') }
  let added = false
  for (const k of need[reason]) {
    const v = u.slots[k]?.trim()
    if (v && (k !== 'date' || validDate(v)) && (k !== 'pincode' || /^\d{6}$/.test(v))) { slots[k] = v; added = true }
  }
  const missing = need[reason].find(k => !slots[k])
  if (!missing && (added || !confirm)) return { reason, slots, confirm: true, status: 'Active', reply: say(c, 'confirm', need[reason].map(k => slots[k]).join(', ')) }
  const ask = missing ? say(c, missing) : say(c, 'confirm', need[reason].map(k => slots[k]).join(', '))
  const prefix = u.intent === 'info' ? say(c, 'info') + ' ' : !added && !target ? say(c, 'unclear') + ' ' : ''
  if (u.intent === 'info' && !missing) return { reason, slots, confirm, reply: prefix + say(c, 'pending', need[reason].map(k => slots[k]).join(', ')) }
  return { reason, slots, confirm, reply: u.reply || prefix + ask }
}
