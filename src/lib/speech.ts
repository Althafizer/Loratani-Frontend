const DIGITS = [
	'nol',
	'satu',
	'dua',
	'tiga',
	'empat',
	'lima',
	'enam',
	'tujuh',
	'delapan',
	'sembilan'
];
const SCALES: [size: number, name: string][] = [
	[1_000_000_000, 'miliar'],
	[1_000_000, 'juta'],
	[1000, 'ribu'],
	[100, 'ratus'],
	[10, 'puluh']
];

/** Bilangan bulat dalam kata. Contoh: 7831 menjadi "tujuh ribu delapan ratus tiga puluh satu". */
export function numberWords(n: number): string {
	if (n < 10) return DIGITS[n];
	if (n === 10) return 'sepuluh';
	if (n === 11) return 'sebelas';
	if (n < 20) return `${DIGITS[n - 10]} belas`;
	const [size, name] = SCALES.find(([scale]) => n >= scale)!;
	const count = Math.floor(n / size);
	// Seratus dan seribu, tetapi "satu juta".
	const head = count === 1 && size <= 1000 ? `se${name}` : `${numberWords(count)} ${name}`;
	return n % size ? `${head} ${numberWords(n % size)}` : head;
}

/** Angka di belakang koma dibaca satu per satu: "6,25" menjadi "enam koma dua lima". */
function readNumber(text: string): string {
	// Titik diikuti tepat tiga angka adalah pemisah ribuan; selain itu desimal gaya Inggris dari AI.
	const [whole, part] = /^[1-9]\d{0,2}(\.\d{3})+(,|$)/.test(text)
		? text.replaceAll('.', '').split(',')
		: text.split(/[.,]/);
	const words = Number(whole) < 1e12 ? numberWords(Number(whole)) : whole;
	return part
		? `${words} koma ${[...part].map((digit) => DIGITS[Number(digit)]).join(' ')}`
		: words;
}

const WORDS: [RegExp, string][] = [
	[/[*_#•]+/g, ' '],
	[/\bRp\.?\s*(\d+(?:\.\d{3})*)/g, '$1 rupiah'],
	[/(\d)\s*x\b/gi, '$1 kali'],
	// Satuan yang menempel, contoh "25kg".
	[/(\d)(?=[a-z])/gi, '$1 '],
	[/(\d)\s*[–-]\s*(?=\d)/g, '$1 sampai '],
	[/\s*%/g, ' persen'],
	[/\s*°\s*C\b/g, ' derajat Celsius'],
	[/\bpH\b/gi, 'pe ha'],
	[/\bNPK\b/g, 'en pe ka'],
	[/\bBMKG\b/g, 'be em ka ge'],
	[/\bAI\b/g, 'a i'],
	[/\bHST\b/g, 'hari setelah tanam'],
	[/\bppm\b/g, 'pe pe em'],
	[/\bkg\b/g, 'kilogram'],
	[/\/\s*(ha|hektar|hektare)\b/g, ' per hektare']
];

/** Tiga angka berantai bukan rentang: "NPK 15-15-15" atau tanggal "26-12-2026". */
const CHAIN = /\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?){2,}/g;

/** Tulisan yang siap dibacakan: angka, satuan, dan singkatan ditulis sebagai kata. */
export const toSpeech = (text: string): string =>
	WORDS.reduce(
		(out, [pattern, word]) => out.replace(pattern, word),
		text.replace(CHAIN, (chain) => chain.replace(/\s*[–-]\s*/g, ', '))
	).replace(/[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?(?!\d)|\d+(?:[.,]\d+)?/g, readNumber);

/** Dipecah per kalimat, karena sebagian browser berhenti sendiri di tengah bacaan yang panjang. */
export const sentencesOf = (text: string): string[] =>
	text
		.split(/(?<=[.!?])\s+|\n+/)
		.map((sentence) => sentence.trim())
		.filter(Boolean);
