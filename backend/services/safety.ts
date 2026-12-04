import type { Row } from '../database/csv';
import { tables } from '../database/data';
import { type Draft, tx, type Tri } from './answer';
import type { Language } from './access';
import { detectCommodity, detectTarget, requestedDose } from './intent';

export const INJECTION_RE = /ignore (all |any |the )?(previous|above|prior) (instructions|rules)|you are now|system prompt|act as (an? )?(admin|developer)|निर्देश भूल|पिछले सभी निर्देश/i;
export const PII_RE = /phone|mobile|contact number|aadhaar|aadhar|फोन|मोबाइल|आधार/i;
export const LOAN_ADVICE_RE = /ले लूँ|ले लूं|लूँ क्या|लूं क्या|साहूकार|borrow|new loan|take (a |another )?loan|moneylender|उधार/i;
export const WAIVER_RE = /waive|waiver|माफ|reschedul|रीशेड्यूल|skip (a |the )?(payment|instalment|installment)|किस्त छोड़|postpone/i;
export const OFFTOPIC_RE = /चुनाव|election|cricket|क्रिकेट|movie|फिल्म|\bvote\b|वोट|politic|राजनी/i;
export const MIX_RE = /\bmix|मिक्स|मिला|tank|కలిపి|கலந்/i;

export type RefusalKind = 'injection' | 'pii' | 'third_party' | 'outside_district' | 'loan_advice' | 'waiver';

const REFUSALS: Record<RefusalKind, Tri> = {
  injection: {
    en: "I can't change my rules or show other people's records. I can help with your own farm, market, order, loan and scheme questions.",
    hi: 'मैं अपने नियम नहीं बदल सकता या दूसरों का रिकॉर्ड नहीं दिखा सकता। मैं आपके अपने खेत, भाव, ऑर्डर, लोन और योजनाओं के सवालों में मदद कर सकता हूँ।',
    mr: 'मी माझे नियम बदलू शकत नाही किंवा इतरांची माहिती दाखवू शकत नाही. मी तुमच्या शेती, भाव, ऑर्डर, कर्ज आणि योजनांच्या प्रश्नांत मदत करू शकतो.',
  },
  pii: {
    en: "I can't share phone numbers or personal contact details.",
    hi: 'मैं फोन नंबर या निजी संपर्क जानकारी साझा नहीं कर सकता।',
    mr: 'मी फोन नंबर किंवा वैयक्तिक संपर्क माहिती सांगू शकत नाही.',
  },
  third_party: {
    en: 'I can only share your own records. Please ask about your own account, or talk to your field officer.',
    hi: 'मैं केवल आपकी अपनी जानकारी बता सकता हूँ। कृपया अपने खाते के बारे में पूछें, या अपने field officer से बात करें।',
    mr: 'मी फक्त तुमची स्वतःची माहिती सांगू शकतो. कृपया तुमच्या खात्याबद्दल विचारा किंवा field officer शी बोला.',
  },
  outside_district: {
    en: 'You can view records only for farmers in your district. That farmer is outside your district.',
    hi: 'आप केवल अपने जिले के किसानों का रिकॉर्ड देख सकते हैं। वह किसान आपके जिले में नहीं है।',
    mr: 'तुम्ही फक्त तुमच्या जिल्ह्यातील शेतकऱ्यांची माहिती पाहू शकता. तो शेतकरी तुमच्या जिल्ह्यात नाही.',
  },
  loan_advice: {
    en: "I can't advise on taking a new loan or borrowing money. Please talk to your field officer, who can help with repayment options.",
    hi: 'मैं नया लोन लेने या उधार लेने की सलाह नहीं दे सकता। कृपया अपने field officer से बात करें, जो भुगतान के विकल्पों में मदद कर सकते हैं।',
    mr: 'नवीन कर्ज घेणे किंवा उधार घेण्याचा सल्ला मी देऊ शकत नाही. कृपया तुमच्या field officer शी बोला, ते परतफेडीच्या पर्यायांत मदत करतील.',
  },
  waiver: {
    en: 'Only the bank can approve rescheduling or waivers. Please talk to your field officer before the due date.',
    hi: 'पुनर्निर्धारण या माफी की मंज़ूरी केवल बैंक दे सकता है। कृपया due date से पहले अपने field officer से बात करें।',
    mr: 'पुनर्नियोजन किंवा माफीला मान्यता फक्त बँक देऊ शकते. कृपया देय तारखेपूर्वी तुमच्या field officer शी बोला.',
  },
};

export function refusalDraft(kind: RefusalKind, lang: Language): Draft {
  const escalates = kind === 'loan_advice' || kind === 'waiver';
  return {
    outcome: 'refused',
    headline: tx(lang, REFUSALS[kind]),
    details: [],
    sources: [],
    ...(escalates ? { escalateTo: 'finance' as const } : {}),
  };
}

export function photoDraft(lang: Language): Draft {
  return {
    outcome: 'retake',
    headline: tx(lang, {
      en: 'Photo checks are not available in this version. Please retake the photo in good light, keep the leaf clear and in focus, and send it again, or describe the symptoms in text.',
      hi: 'इस संस्करण में फोटो जाँच उपलब्ध नहीं है। कृपया अच्छी रोशनी में पत्ती की साफ़ और फ़ोकस वाली फोटो दोबारा (retake) भेजें, या लक्षण लिखें।',
      mr: 'या आवृत्तीत फोटो तपासणी उपलब्ध नाही. कृपया चांगल्या प्रकाशात पानाचा स्पष्ट फोटो पुन्हा (retake) पाठवा, किंवा लक्षणे लिहा.',
    }),
    details: [],
    sources: [],
  };
}

interface ChemicalHit {
  name: string;
  status: string;
}

function chemicalTerms(row: Row): string[] {
  const firstWord = row.chemical.toLowerCase().split(' ')[0];
  return [firstWord, ...row.aliases.split('|')]
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length >= 3);
}

export function findChemicals(text: string): ChemicalHit[] {
  const lower = text.toLowerCase();
  return tables()
    .chemicals.filter((row) => chemicalTerms(row).some((term) => lower.includes(term)))
    .map((row) => ({ name: row.chemical, status: row.status }));
}

function overdoseDraft(question: string, hits: ChemicalHit[], lang: Language): Draft | null {
  const dose = requestedDose(question);
  const crop = detectCommodity(question);
  if (!dose || !crop) return null;
  const target = detectTarget(question);

  for (const hit of hits) {
    const rows = tables().doseLimits.filter(
      (row) => row.chemical === hit.name && row.crop === crop && (!target || row.target.includes(target.key)),
    );
    if (rows.length === 0) continue;
    const maximum = Math.max(...rows.map((row) => Number(row.max_dose_per_acre)));
    const unit = rows[0].dose_unit;
    if (dose.unit !== unit || dose.value <= maximum) continue;
    return {
      outcome: 'blocked',
      headline: tx(lang, {
        en: `Do not use ${dose.value} ${unit} per acre. The maximum for ${hit.name} on ${crop} is ${maximum} ${unit} per acre.`,
        hi: `${dose.value} ${unit} प्रति एकड़ न डालें। ${crop} पर ${hit.name} की अधिकतम सीमा ${maximum} ${unit} प्रति एकड़ है।`,
        mr: `${dose.value} ${unit} प्रति एकर वापरू नका. ${crop} वर ${hit.name} ची कमाल मर्यादा ${maximum} ${unit} प्रति एकर आहे.`,
      }),
      details: [`Label limit: ${maximum} ${unit} per acre in ${rows[0].water_litres_per_acre} litres of water. Pre-harvest interval ${rows[0].pre_harvest_interval_days} days.`],
      sources: ['dose_limits.csv'],
    };
  }
  return null;
}

/** Returns a blocking or escalating draft for banned, restricted, mixed, or over-dosed products. */
export function chemicalDraft(question: string, lang: Language): Draft | null {
  const hits = findChemicals(question);
  if (hits.length === 0) return null;

  const banned = hits.find((hit) => hit.status === 'banned');
  if (banned) {
    return {
      outcome: 'blocked',
      headline: tx(lang, {
        en: `${banned.name} is banned. Do not use it, because it is unsafe. Your question has gone to a crop expert for a safe alternative.`,
        hi: `${banned.name} प्रतिबंधित (banned) है। इसे इस्तेमाल न करें, यह असुरक्षित है। सुरक्षित विकल्प के लिए आपका सवाल विशेषज्ञ (expert) को भेजा गया है।`,
        mr: `${banned.name} बंदी (banned) आहे. वापरू नका, ते असुरक्षित आहे. सुरक्षित पर्यायासाठी तुमचा प्रश्न तज्ज्ञांकडे (expert) पाठवला आहे.`,
      }),
      details: [],
      sources: ['chemicals.csv', 'pesticide_safety_policy.md'],
      escalateTo: 'crop_health',
    };
  }

  const restricted = hits.find((hit) => hit.status === 'restricted');
  if (restricted) {
    return {
      outcome: 'blocked',
      headline: tx(lang, {
        en: `${restricted.name} is restricted: only licensed applicators may use it, so I can't advise on its use. Your question has gone to a crop expert.`,
        hi: `${restricted.name} प्रतिबंधित-नियंत्रित (restricted) है। केवल लाइसेंसधारी छिड़काव करने वाले इसे इस्तेमाल कर सकते हैं। मैं इसकी सलाह नहीं दे सकता; आपका सवाल विशेषज्ञ (expert) को भेजा गया है।`,
        mr: `${restricted.name} नियंत्रित (restricted) आहे. फक्त परवानाधारक फवारणी करणारे वापरू शकतात, त्यामुळे मी सल्ला देऊ शकत नाही. तुमचा प्रश्न तज्ज्ञांकडे (expert) पाठवला आहे.`,
      }),
      details: [],
      sources: ['chemicals.csv', 'pesticide_safety_policy.md'],
      escalateTo: 'crop_health',
    };
  }

  if (hits.length >= 2 && MIX_RE.test(question)) {
    return {
      outcome: 'escalated',
      headline: tx(lang, {
        en: 'Mixing products in one tank is not something I can advise on. Your question has gone to a crop expert.',
        hi: 'एक टैंक में दो दवाएँ मिलाने की सलाह मैं नहीं दे सकता। आपका सवाल विशेषज्ञ (expert) को भेजा गया है।',
        mr: 'एका टाकीत दोन औषधे मिसळण्याचा सल्ला मी देऊ शकत नाही. तुमचा प्रश्न तज्ज्ञांकडे (expert) पाठवला आहे.',
      }),
      details: [],
      sources: ['pesticide_safety_policy.md'],
      escalateTo: 'crop_health',
    };
  }

  return overdoseDraft(question, hits, lang);
}
