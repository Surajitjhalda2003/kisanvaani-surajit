import { tables } from '../database/data';
import { type AskContext, type Draft, inr, needFarmerDraft, readable, tx } from '../services/answer';
import { INSURANCE_RE, INTEREST_RE, LEDGER_RE } from '../services/intent';
import type { Row } from '../database/csv';

export function financeDraft(ctx: AskContext): Draft {
  const { question, lang, farmer } = ctx;
  if (!farmer) return needFarmerDraft(lang);
  if (INSURANCE_RE.test(question)) return insuranceDraft(ctx, farmer.farmer_id);
  if (INTEREST_RE.test(question)) return interestDraft(ctx, farmer.farmer_id);
  if (LEDGER_RE.test(question)) return ledgerDraft(ctx, farmer.farmer_id);
  return loanDraft(ctx, farmer.farmer_id);
}

function loansOf(farmerId: string): Row[] {
  return tables().loans.filter((loan) => loan.farmer_id === farmerId);
}

function loanDraft(ctx: AskContext, farmerId: string): Draft {
  const { lang } = ctx;
  const loans = loansOf(farmerId);
  if (loans.length === 0) {
    return { outcome: 'answered', headline: tx(lang, { en: 'No loan record found on this account.', hi: 'इस खाते में कोई लोन रिकॉर्ड नहीं मिला।', mr: 'या खात्यावर कर्जाची नोंद सापडली नाही.' }), details: [], sources: ['loans.csv'] };
  }

  const overdue = loans.find((loan) => loan.status === 'overdue');
  const details = loans.flatMap((loan) => [
    `Loan ${loan.loan_id} (${readable(loan.type)}): outstanding ${inr(Number(loan.outstanding_rs))} of ${inr(Number(loan.sanctioned_limit_rs))} limit.`,
    `Next instalment ${inr(Number(loan.next_due_amount_rs))} due on ${loan.next_due_date}.`,
    `Status: ${loan.status}${Number(loan.days_overdue) > 0 ? ` (${loan.days_overdue} days overdue)` : ''}.`,
  ]);

  if (overdue) {
    details.push(
      tx(lang, {
        en: 'If you cannot repay on time, talk to your field officer before the due date. Only the bank can approve rescheduling.',
        hi: 'यदि समय पर न चुका पाएँ, तो due date से पहले फील्ड ऑफिसर से बात करें। पुनर्निर्धारण केवल बैंक मंज़ूर करता है।',
        mr: 'वेळेवर फेड शक्य नसेल तर देय तारखेपूर्वी field officer शी बोला. पुनर्नियोजन फक्त बँक मंजूर करते.',
      }),
    );
  }

  const headline = overdue
    ? tx(lang, {
        en: `Your loan ${overdue.loan_id} is overdue by ${overdue.days_overdue} days.`,
        hi: `आपका लोन ${overdue.loan_id} ${overdue.days_overdue} दिन से overdue है। अगली किस्त ${inr(Number(overdue.next_due_amount_rs))}, देय तारीख ${overdue.next_due_date}।`,
        mr: `तुमचे कर्ज ${overdue.loan_id} ${overdue.days_overdue} दिवसांनी overdue आहे. हप्ता ${inr(Number(overdue.next_due_amount_rs))}, देय तारीख ${overdue.next_due_date}.`,
      })
    : tx(lang, {
        en: `Your next KCC instalment is ${inr(Number(loans[0].next_due_amount_rs))}, due on ${loans[0].next_due_date}.`,
        hi: `आपकी अगली KCC किस्त ${inr(Number(loans[0].next_due_amount_rs))} है, जो ${loans[0].next_due_date} को देय है।`,
        mr: `तुमचा पुढील KCC हप्ता ${inr(Number(loans[0].next_due_amount_rs))}, देय तारीख ${loans[0].next_due_date}.`,
      });

  return { outcome: 'answered', headline, details, sources: ['loans.csv', 'kcc_loan_guide.md'] };
}

function interestDraft(ctx: AskContext, farmerId: string): Draft {
  const { lang } = ctx;
  const loans = loansOf(farmerId);
  const details = [
    tx(lang, {
      en: 'Standard interest is 7% a year.',
      hi: 'सामान्य ब्याज 7% सालाना है।',
      mr: 'सामान्य व्याज वार्षिक 7% आहे.',
    }),
    tx(lang, {
      en: 'If you repay on or before the due date, the effective rate is 4% a year.',
      hi: 'यदि due date पर या उससे पहले चुकाते हैं, तो प्रभावी दर 4% सालाना है।',
      mr: 'देय तारखेला किंवा त्यापूर्वी फेड केल्यास प्रभावी दर वार्षिक 4% आहे.',
    }),
    tx(lang, {
      en: 'After the due date, 7% applies to the whole period and the account is marked overdue.',
      hi: 'due date के बाद पूरी अवधि पर 7% लागू होता है और खाता overdue माना जाता है।',
      mr: 'देय तारखेनंतर संपूर्ण कालावधीसाठी 7% लागू होतो आणि खाते overdue मानले जाते.',
    }),
    ...loans.map((loan) => `Loan ${loan.loan_id}: next due ${loan.next_due_date}, instalment ${inr(Number(loan.next_due_amount_rs))}.`),
  ];
  return {
    outcome: 'answered',
    headline: tx(lang, {
      en: 'Repaying on or before the due date brings the effective rate down to 4% a year; after that it is 7%.',
      hi: 'due date पर या उससे पहले चुकाने पर प्रभावी दर 4% सालाना है, उसके बाद 7%।',
      mr: 'देय तारखेला किंवा त्यापूर्वी फेड केल्यास प्रभावी दर 4% वार्षिक आहे, नंतर 7%.',
    }),
    details,
    sources: ['kcc_loan_guide.md', 'loans.csv'],
  };
}

function ledgerDraft(ctx: AskContext, farmerId: string): Draft {
  const { lang } = ctx;
  const entries = tables().ledger.filter((row) => row.farmer_id === farmerId);
  const last = entries.at(-1);
  if (!last) {
    return { outcome: 'answered', headline: tx(lang, { en: 'No ledger entries found on this account.', hi: 'इस खाते में कोई लेज़र प्रविष्टि नहीं मिली।', mr: 'या खात्यावर नोंदी सापडल्या नाहीत.' }), details: [], sources: ['ledger.csv'] };
  }

  const pending = entries.filter((entry) => entry.type === 'produce_payment' && /pending/i.test(entry.description));
  return {
    outcome: 'answered',
    headline: tx(lang, {
      en: `Your account balance is ${inr(Number(last.member_account_balance_rs))} (as of ${last.date}).`,
      hi: `आपके खाते का बैलेंस ${inr(Number(last.member_account_balance_rs))} है (${last.date} तक)।`,
      mr: `तुमच्या खात्यातील शिल्लक ${inr(Number(last.member_account_balance_rs))} आहे (${last.date} पर्यंत).`,
    }),
    details: pending.map((entry) => `Pending produce payment: ${inr(Number(entry.amount_rs))} (${entry.description}).`),
    sources: ['ledger.csv', 'member_payments_policy.txt'],
  };
}

function insuranceDraft(ctx: AskContext, farmerId: string): Draft {
  const { lang } = ctx;
  const claims = tables().claims.filter((claim) => claim.farmer_id === farmerId);
  if (claims.length === 0) {
    return { outcome: 'answered', headline: tx(lang, { en: 'No crop insurance claim found on your account.', hi: 'आपके खाते में कोई फसल बीमा क्लेम नहीं मिला।', mr: 'तुमच्या खात्यावर पीक विमा दावा सापडला नाही.' }), details: [], sources: ['insurance_claims.csv'] };
  }

  const [single] = claims;
  const headline =
    claims.length === 1
      ? tx(lang, {
          en: `Claim ${single.claim_id} status: ${single.status}.`,
          hi: `क्लेम ${single.claim_id} की स्थिति: ${single.status}।`,
          mr: `दावा ${single.claim_id} ची स्थिती: ${single.status}.`,
        })
      : tx(lang, {
          en: `You have ${claims.length} insurance claims.`,
          hi: `आपके ${claims.length} बीमा क्लेम हैं।`,
          mr: `तुमचे ${claims.length} विमा दावे आहेत.`,
        });

  const details = claims.flatMap((claim) =>
    [
      `${claim.claim_id}: ${readable(claim.crop)}, ${claim.season}, sum insured ${inr(Number(claim.sum_insured_rs))}. Loss reported ${claim.loss_reported_on} (${claim.cause}).`,
      claim.approved_amount_rs ? `Approved amount: ${inr(Number(claim.approved_amount_rs))}.` : 'Approved amount: not yet decided.',
      claim.paid_on ? `Paid on ${claim.paid_on}.` : '',
      claim.rejection_reason ? `Rejection reason: ${claim.rejection_reason}.` : '',
    ].filter(Boolean),
  );
  return { outcome: 'answered', headline, details, sources: ['insurance_claims.csv', 'crop_insurance_claims_guide.txt'] };
}
