import en from './en.json' with { type: 'json' };

const AGE = { سنة: 'year', سنتين: '2 years', سنوات: 'years', شهر: 'month', شهرين: '2 months', أشهر: 'months' };
const age = (part) => {
  const m = part.match(/^(?:(\d+) )?(سنة|سنتين|سنوات|شهر|شهرين|أشهر)$/);
  if (!m) return null;
  const [, n, word] = m;
  if (word === 'سنتين' || word === 'شهرين') return AGE[word];
  const unit = AGE[word].replace(/s$/, '');
  return `${n ?? 1} ${unit}${Number(n ?? 1) === 1 ? '' : 's'}`;
};

/** عمر مخزّن مثل «سنة و6 أشهر»؛ لحاله لأن «سنة» كخيار معناها year مش 1 year */
export const translateAge = (s) => {
  const parts = s.split(' و').map(age);
  return parts.includes(null) ? s : parts.join(' and ');
};

/** النص العربي ← الإنجليزي. اللي مش بالقاموس (كلام المستخدمين) بيضل زي ما هو */
export function translate(s) {
  const [, lead, core, tail] = s.match(/^([\s\u200F]*)([\s\S]*?)(\s*)$/);
  const hit = en[core] ?? (translateAge(core) !== core ? translateAge(core) : null);
  return hit ? lead.replace('\u200F', '') + hit + tail : s;
}
