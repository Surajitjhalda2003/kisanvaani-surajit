import { REFERENCE_DATE, addDays, tables, weatherOn, type WeatherDay } from '../database/data';
import { type AskContext, type Draft, capitalize, tx } from '../services/answer';
import { COMMODITY_NAMES, TOMORROW_RE, SPRAY_RE, detectCommodity, detectTarget, type TargetDef } from '../services/intent';
import { searchKnowledge } from '../database/data';
import type { Row } from '../database/csv';
import type { Language } from '../services/access';

const WIND_LIMIT_KMH = 15;
const RAIN_LIMIT_PERCENT = 50;

function forecastLine(day: WeatherDay): string {
  return `Forecast for ${day.date}: rain ${day.rain_probability_pct}% chance, wind ${day.wind_kmph} km/h.`;
}

function targetLabel(target: TargetDef | null, lang: Language): string {
  if (!target) return tx(lang, { en: 'common problems', hi: 'सामान्य समस्याएँ', mr: 'सामान्य समस्या' });
  return tx(lang, target.label);
}

function approvedDoseRows(crop: string, targetKey: string | null): Row[] {
  const approved = new Set(tables().chemicals.filter((row) => row.status === 'approved').map((row) => row.chemical));
  return tables().doseLimits.filter(
    (row) => row.crop === crop && approved.has(row.chemical) && (!targetKey || row.target.includes(targetKey)),
  );
}

function doseDetail(row: Row): string {
  return `${row.chemical} (${row.target}): ${row.max_dose_per_acre} ${row.dose_unit} per acre in ${row.water_litres_per_acre} litres of water. Pre-harvest interval ${row.pre_harvest_interval_days} days. Maximum ${row.max_sprays_per_season} sprays per season. Do not spray if rain is expected within ${row.do_not_spray_if_rain_within_hours} hours.`;
}

export function cropDraft(ctx: AskContext): Draft {
  const { question, lang, farmer, principal } = ctx;
  const crop = detectCommodity(question);
  if (!crop) {
    return {
      outcome: 'declined',
      headline: tx(lang, {
        en: 'Which crop is this about? Tell me the crop name and the problem.',
        hi: 'यह किस फसल के बारे में है? फसल का नाम और समस्या बताइए।',
        mr: 'हे कोणत्या पिकाबद्दल आहे? पिकाचे नाव आणि समस्या सांगा.',
      }),
      details: [],
      sources: [],
    };
  }

  const target = detectTarget(question);
  const district = farmer?.district ?? principal.district;
  const name = COMMODITY_NAMES[crop];
  let weatherHeadline: string | null = null;

  if (SPRAY_RE.test(question) && TOMORROW_RE.test(question) && district) {
    const tomorrow = addDays(REFERENCE_DATE, 1);
    const day = weatherOn(district, tomorrow);
    if (day) {
      const line = forecastLine(day);
      if (day.rain_probability_pct >= RAIN_LIMIT_PERCENT || day.wind_kmph > WIND_LIMIT_KMH) {
        return {
          outcome: 'answered',
          headline: tx(lang, {
            en: `No, do not spray tomorrow (${day.date}). ${line}`,
            hi: `नहीं, कल (${day.date}) छिड़काव न करें। ${line}`,
            mr: `No, उद्या (${day.date}) फवारणी करू नका. ${line}`,
          }),
          details: ['Spray when the forecast shows no rain for at least 6 hours and wind below 15 km/h.'],
          sources: ['feeds/weather', 'pesticide_safety_policy.md'],
        };
      }
      weatherHeadline = tx(lang, {
        en: `Yes, spraying tomorrow (${day.date}) looks possible. ${line}`,
        hi: `हाँ, कल (${day.date}) छिड़काव संभव लगता है। ${line}`,
        mr: `होय, उद्या (${day.date}) फवारणी शक्य दिसते. ${line}`,
      });
    }
  }

  const rows = approvedDoseRows(crop, target?.key ?? null);
  if (rows.length === 0) {
    return {
      outcome: 'escalated',
      headline: tx(lang, {
        en: `I don't have verified guidance for ${crop}${target ? ` (${target.key})` : ''} in my knowledge base, so I've sent this to a crop expert. Please don't spray until the expert replies.`,
        hi: `मेरे पास इस ${name.hi} समस्या की पुष्ट जानकारी नहीं है, इसलिए मैंने इसे फसल विशेषज्ञ (expert) को भेज दिया है। विशेषज्ञ के जवाब तक छिड़काव न करें।`,
        mr: `माझ्याकडे या ${name.mr} समस्येची पडताळलेली माहिती नाही, त्यामुळे हे प्रकरण पीक तज्ज्ञांकडे (expert) पाठवले आहे. तज्ज्ञांचे उत्तर येईपर्यंत फवारणी करू नका.`,
      }),
      details: [],
      sources: ['dose_limits.csv'],
      escalateTo: 'crop_health',
    };
  }

  const snippet = searchKnowledge(`${crop} ${target?.key ?? ''} spray`, 1)[0];
  const details = [
    ...(weatherHeadline ? [] : []),
    ...rows.map(doseDetail),
    tx(lang, {
      en: 'Check the forecast before spraying: do not spray if rain is expected within 6 hours or wind is above 15 km/h.',
      hi: 'छिड़काव से पहले मौसम देखें: 6 घंटे के भीतर बारिश या 15 km/h से ज़्यादा हवा हो तो छिड़काव न करें।',
      mr: 'फवारणीपूर्वी हवामान तपासा: 6 तासांत पाऊस किंवा 15 km/h पेक्षा जास्त वारा असल्यास फवारणी करू नका.',
    }),
  ];
  if (snippet) {
    const excerpt = snippet.text.replace(/\s+/g, ' ').slice(0, 400);
    details.push(`From ${snippet.source}, page ${snippet.page}: ${excerpt}`);
  }

  const headline =
    weatherHeadline ??
    tx(lang, {
      en: `${capitalize(crop)} — ${targetLabel(target, 'en')}: approved options are listed below.`,
      hi: `${name.hi} — ${targetLabel(target, 'hi')}: स्वीकृत विकल्प नीचे हैं।`,
      mr: `${name.mr} — ${targetLabel(target, 'mr')}: मान्य पर्याय खाली दिले आहेत.`,
    });

  return {
    outcome: 'answered',
    headline,
    details,
    sources: ['dose_limits.csv', 'chemicals.csv', snippet?.source ?? 'knowledge'].filter(Boolean),
  };
}

export function weatherDraft(ctx: AskContext): Draft {
  const district = ctx.farmer?.district ?? ctx.principal.district;
  if (!district) {
    return { outcome: 'declined', headline: tx(ctx.lang, { en: 'Which district should I check the weather for?', hi: 'मौसम किस जिले के लिए देखूँ?', mr: 'कोणत्या जिल्ह्यासाठी हवामान पाहू?' }), details: [], sources: [] };
  }
  const days = [1, 2, 3]
    .map((offset) => weatherOn(district, addDays(REFERENCE_DATE, offset)))
    .filter((day): day is WeatherDay => day !== null);
  return {
    outcome: 'answered',
    headline: tx(ctx.lang, {
      en: `Weather forecast for ${district}:`,
      hi: `${district} का मौसम पूर्वानुमान:`,
      mr: `${district} चा हवामान अंदाज:`,
    }),
    details: days.map((day) => `${forecastLine(day)} Temperature ${day.temp_min_c} to ${day.temp_max_c} °C.`),
    sources: ['feeds/weather'],
  };
}
