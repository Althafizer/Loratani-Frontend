import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { todayWib } from '../src/lib/date.ts';
import type { Condition, Period, Zone } from '../src/lib/types.ts';
import { deviceState, REGIONS, sampleAdvice, seed, type Account } from './data.ts';

/**
 * Tiruan backend Loratani untuk `npm run demo`. Datanya di memori dan isian tidak diperiksa
 * ulang. Token tidak ditandatangani, jadi server ini hanya boleh dibuka di 127.0.0.1.
 */

const ADVICE_DELAY_MS = 5000;

class Failure extends Error {
	constructor(
		readonly status: number,
		message: string,
		readonly code: string | null = null
	) {
		super(message);
	}
}

interface Call {
	params: string[];
	query: URLSearchParams;
	body: Record<string, unknown>;
	request: IncomingMessage;
}
type Handler = (call: Call) => unknown;

function login(user: Account) {
	const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
	const token = (days: number) =>
		[
			encode({ alg: 'none' }),
			encode({
				sub: user.id,
				role: user.role,
				exp: Math.floor(Date.now() / 1000) + days * 86_400
			}),
			'demo'
		].join('.');
	return { access_token: token(1), refresh_token: token(7), user: publicUser(user) };
}

function publicUser({ id, full_name, email, role, status, created_at }: Account) {
	return { id, full_name, email, role, status, created_at };
}

function createHandlers(): [method: string, path: RegExp, handler: Handler][] {
	const db = seed();
	const now = () => new Date().toISOString();

	function userOf(token: string | undefined): Account {
		let sub: unknown;
		try {
			const payload = Buffer.from(token?.split('.')[1] ?? '', 'base64url').toString();
			sub = (JSON.parse(payload) as { sub?: unknown }).sub;
		} catch {
			// Ditangani di bawah sebagai token yang tidak dikenal.
		}
		const user = db.users.find(({ id }) => id === sub);
		if (!user) throw new Failure(401, 'Invalid token');
		return user;
	}
	const caller = ({ request }: Call) => userOf(request.headers.authorization?.slice(7));

	function requireAdmin(call: Call): void {
		if (caller(call).role === 'user') throw new Failure(403, 'Hanya admin atau moderator');
	}
	function findUser(id: string): Account {
		const user = db.users.find((item) => item.id === id);
		if (!user) throw new Failure(404, 'Data tidak ditemukan.');
		return user;
	}
	function requireFreeEmail(email: unknown, except?: string): void {
		if (db.users.some((user) => user.email === email && user.id !== except)) {
			throw new Failure(400, 'Email sudah terdaftar!', 'EMAIL_ALREADY_EXISTS');
		}
	}

	// Data milik orang lain dijawab 404, sama seperti backend asli.
	function findPeriod(call: Call, id = call.params[0]) {
		const user = caller(call);
		const period = db.periods.find((item) => item.id === id && item.user_id === user.id);
		if (!period) throw new Failure(404, 'Periode tanam tidak ditemukan');
		return period;
	}
	function findZone(call: Call, id = call.params[0]): Zone {
		caller(call);
		const zone = db.zones.find((item) => item.id === id);
		if (!zone) throw new Failure(404, 'Zona tidak ditemukan');
		findPeriod(call, zone.planting_period_id);
		return zone;
	}
	function findCondition(call: Call): Condition {
		caller(call);
		const condition = db.conditions.find((item) => item.id === call.params[0]);
		if (!condition) throw new Failure(404, 'Condition tidak ditemukan');
		findZone(call, condition.zone_id);
		return condition;
	}
	function requireGrowing(zone: Zone): Zone {
		if (zone.harvest_date) throw new Failure(409, 'Zona sudah dipanen');
		return zone;
	}
	function requireFreeSpot(
		spot: Pick<Condition, 'zone_id' | 'input_date' | 'coordinate'>,
		except?: string
	) {
		const taken = db.conditions.some(
			(item) =>
				item.id !== except &&
				item.zone_id === spot.zone_id &&
				item.input_date === spot.input_date &&
				item.coordinate.lat === spot.coordinate.lat &&
				item.coordinate.lng === spot.coordinate.lng
		);
		if (taken) {
			throw new Failure(
				409,
				'Data condition untuk zona, tanggal, dan koordinat yang sama sudah ada'
			);
		}
	}

	/** Seperti worker MQTT backend asli: catatan dari alat disalin tiap hari dan mengikuti alatnya. */
	function followDevice(zone: Zone): void {
		if (zone.harvest_date) return;
		const today = todayWib();
		const [latest] = db.conditions
			.filter(({ zone_id, device_node_id }) => zone_id === zone.id && device_node_id)
			.sort((a, b) => b.input_date.localeCompare(a.input_date));
		const device = db.devices.find(({ id }) => id === latest?.device_node_id);
		const sent = deviceState().nodes.find(({ id }) => id === device?.simulator_id);
		if (!sent?.ph) return;
		let current = latest;
		if (latest.input_date !== today) {
			current = { ...latest, id: randomUUID(), input_date: today, recommendations: [] };
			db.conditions.push(current);
		}
		Object.assign(current, {
			ph: sent.ph,
			humidity: sent.lembap,
			temperature: sent.suhu,
			nitrogen: sent.n,
			fosfor: sent.p,
			kalium: sent.k,
			updated_at: now()
		});
	}

	function deleteZones(remove: (zone: Zone) => boolean): void {
		const ids = new Set(db.zones.filter(remove).map(({ id }) => id));
		db.zones = db.zones.filter(({ id }) => !ids.has(id));
		db.conditions = db.conditions.filter(({ zone_id }) => !ids.has(zone_id));
		db.links = db.links.filter(({ zone_id }) => !ids.has(zone_id));
	}
	function deletePeriods(remove: (period: { id: string; user_id: string }) => boolean): void {
		const ids = new Set(db.periods.filter(remove).map(({ id }) => id));
		db.periods = db.periods.filter(({ id }) => !ids.has(id));
		deleteZones(({ planting_period_id }) => ids.has(planting_period_id));
	}

	return [
		[
			'POST',
			/^\/auth\/register$/,
			({ body }) => {
				requireFreeEmail(body.email);
				const user = {
					...(body as unknown as Account),
					id: randomUUID(),
					role: 'user' as const,
					status: 'active' as const,
					phone_number: null,
					created_at: now(),
					updated_at: now()
				};
				db.users.push(user);
				return publicUser(user);
			}
		],
		[
			'POST',
			/^\/auth\/login$/,
			({ body }) => {
				const user = db.users.find(({ email }) => email === body.identifier);
				if (user && user.status !== 'active')
					throw new Failure(401, `This account is ${user.status}!`);
				if (user?.password !== body.password || !user) {
					throw new Failure(401, 'Invalid email or password');
				}
				return login(user);
			}
		],
		['POST', /^\/auth\/refresh$/, ({ body }) => login(userOf(body.refresh_token as string))],
		['POST', /^\/auth\/logout$/, () => null],
		['GET', /^\/user\/me$/, (call) => ({ ...caller(call), password: undefined })],
		[
			'PATCH',
			/^\/user\/me$/,
			(call) => {
				const user = caller(call);
				// Backend asli juga menjawab 500 tanpa kode khusus untuk email yang sudah dipakai.
				if (db.users.some((item) => item !== user && item.email === call.body.email)) {
					throw new Failure(500, 'Internal database error', 'INTERNAL_ERROR');
				}
				Object.assign(user, call.body, { updated_at: now() });
				return { ...user, password: undefined };
			}
		],

		[
			'GET',
			/^\/admin\/user$/,
			(call) => {
				requireAdmin(call);
				return db.users.map(publicUser);
			}
		],
		[
			'GET',
			/^\/admin\/user\/([^/]+)$/,
			(call) => {
				requireAdmin(call);
				return publicUser(findUser(call.params[0]));
			}
		],
		[
			'PATCH',
			/^\/admin\/user\/([^/]+)$/,
			(call) => {
				requireAdmin(call);
				const user = findUser(call.params[0]);
				requireFreeEmail(call.body.email, user.id);
				return publicUser(Object.assign(user, call.body));
			}
		],
		[
			'DELETE',
			/^\/admin\/user\/([^/]+)$/,
			(call) => {
				requireAdmin(call);
				const user = findUser(call.params[0]);
				db.users = db.users.filter((item) => item !== user);
				deletePeriods(({ user_id }) => user_id === user.id);
				return publicUser(user);
			}
		],
		[
			'POST',
			/^\/admin\/user\/([^/]+)\/reset-password$/,
			(call) => {
				requireAdmin(call);
				const user = findUser(call.params[0]);
				user.password = user.email;
				return publicUser(user);
			}
		],

		[
			'GET',
			/^\/periods$/,
			(call) => {
				const user = caller(call);
				return db.periods.filter(({ user_id }) => user_id === user.id);
			}
		],
		[
			'POST',
			/^\/periods$/,
			(call) => {
				const period = {
					description: null,
					...(call.body as unknown as Omit<Period, 'id' | 'description'>),
					id: randomUUID(),
					user_id: caller(call).id
				};
				db.periods.push(period);
				return period;
			}
		],
		['GET', /^\/periods\/([^/]+)$/, (call) => findPeriod(call)],
		['PATCH', /^\/periods\/([^/]+)$/, (call) => Object.assign(findPeriod(call), call.body)],
		[
			'DELETE',
			/^\/periods\/([^/]+)$/,
			(call) => {
				const period = findPeriod(call);
				deletePeriods(({ id }) => id === period.id);
				return period;
			}
		],
		[
			'GET',
			/^\/periods\/([^/]+)\/zones$/,
			(call) => {
				const period = findPeriod(call);
				return db.zones.filter(({ planting_period_id }) => planting_period_id === period.id);
			}
		],
		[
			'POST',
			/^\/periods\/([^/]+)\/zones$/,
			(call) => {
				const zone: Zone = {
					...(call.body as unknown as Zone),
					id: randomUUID(),
					planting_period_id: findPeriod(call).id,
					harvest_date: null
				};
				db.zones.push(zone);
				return zone;
			}
		],

		['GET', /^\/zones\/([^/]+)$/, (call) => findZone(call)],
		[
			'PATCH',
			/^\/zones\/([^/]+)$/,
			(call) => {
				const zone = Object.assign(findZone(call), call.body);
				zone.description ||= null;
				return zone;
			}
		],
		[
			'DELETE',
			/^\/zones\/([^/]+)$/,
			(call) => {
				const zone = findZone(call);
				deleteZones(({ id }) => id === zone.id);
				return zone;
			}
		],
		[
			'PATCH',
			/^\/zones\/([^/]+)\/harvest$/,
			(call) => Object.assign(requireGrowing(findZone(call)), call.body)
		],
		[
			'GET',
			/^\/zones\/([^/]+)\/conditions$/,
			(call) => {
				const zone = findZone(call);
				followDevice(zone);
				const list = db.conditions
					.filter(({ zone_id }) => zone_id === zone.id)
					.sort(
						(a, b) =>
							b.input_date.localeCompare(a.input_date) || b.created_at.localeCompare(a.created_at)
					);
				return [...new Set(list.map(({ input_date }) => input_date))].map((input_date) => ({
					input_date,
					conditions: list.filter((item) => item.input_date === input_date)
				}));
			}
		],
		[
			'POST',
			/^\/zones\/([^/]+)\/conditions$/,
			(call) => {
				const zone = requireGrowing(findZone(call));
				const condition: Condition = {
					...(call.body as unknown as Condition),
					id: randomUUID(),
					zone_id: zone.id,
					created_at: now(),
					updated_at: now(),
					recommendations: []
				};
				condition.notes ||= null;
				requireFreeSpot(condition);
				db.conditions.push(condition);
				return condition;
			}
		],

		[
			'GET',
			/^\/device-nodes$/,
			(call) => {
				caller(call);
				return db.devices;
			}
		],
		[
			'GET',
			/^\/zones\/([^/]+)\/device-node$/,
			(call) => {
				const zone = findZone(call);
				const linked = db.links.filter(({ zone_id }) => zone_id === zone.id);
				return db.devices.filter(({ id }) => linked.some(({ device_id }) => device_id === id));
			}
		],
		[
			'POST',
			/^\/zones\/([^/]+)\/device-node$/,
			(call) => {
				const zone = findZone(call);
				const device = db.devices.find(({ id }) => id === call.body.device_node_id);
				if (!device) throw new Failure(404, 'Device node tidak ditemukan');
				db.links.push({ zone_id: zone.id, device_id: device.id });
				return device;
			}
		],
		[
			'DELETE',
			/^\/zones\/([^/]+)\/device-node\/([^/]+)$/,
			(call) => {
				const zone = findZone(call);
				const device = db.devices.find(({ id }) => id === call.params[1]);
				db.links = db.links.filter(
					({ zone_id, device_id }) => zone_id !== zone.id || device_id !== device?.id
				);
				return device;
			}
		],

		[
			'PATCH',
			/^\/conditions\/([^/]+)$/,
			(call) => {
				const condition = findCondition(call);
				requireGrowing(findZone(call, condition.zone_id));
				requireFreeSpot({ ...condition, ...call.body }, condition.id);
				Object.assign(condition, call.body, { updated_at: now() });
				condition.notes ||= null;
				return condition;
			}
		],
		[
			'DELETE',
			/^\/conditions\/([^/]+)$/,
			(call) => {
				const condition = findCondition(call);
				requireGrowing(findZone(call, condition.zone_id));
				db.conditions = db.conditions.filter((item) => item !== condition);
				return condition;
			}
		],
		[
			'POST',
			/^\/conditions\/([^/]+)\/recommendations\/generate$/,
			(call) => {
				const condition = findCondition(call);
				requireGrowing(findZone(call, condition.zone_id));
				// Backend asli juga menjawab lebih dulu; hasilnya menyusul.
				setTimeout(() => {
					condition.recommendations.push(
						...sampleAdvice(condition).map((item) => ({
							id: randomUUID(),
							condition_id: condition.id,
							...item,
							created_at: now()
						}))
					);
				}, ADVICE_DELAY_MS).unref();
				return null;
			}
		],
		[
			'GET',
			/^\/regional\/(provinces|regencies|districts|villages)$/,
			(call) => {
				caller(call);
				const { params, query } = call;
				const parent = query.get('provinsi') ?? query.get('kota') ?? query.get('kecamatan') ?? '';
				const page = Number(query.get('page') ?? 1);
				const size = Number(query.get('per_page') ?? 20);
				return REGIONS.filter(({ list, kode }) => list === params[0] && kode.startsWith(parent))
					.slice((page - 1) * size, page * size)
					.map(({ kode, nama }) => ({ kode, nama }));
			}
		]
	];
}

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
	let text = '';
	for await (const chunk of request.setEncoding('utf8')) text += chunk;
	return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

/** Menyalakan backend tiruan di port kosong dan mengembalikan alamat API-nya. */
export async function startBackend(): Promise<string> {
	const handlers = createHandlers();

	async function answer(request: IncomingMessage) {
		const url = new URL(request.url ?? '/', 'http://demo');
		const path = url.pathname.replace(/^\/api/, '');
		for (const [method, pattern, handler] of handlers) {
			const match = method === request.method && pattern.exec(path);
			if (!match) continue;
			const params = match.slice(1).map(decodeURIComponent);
			return handler({ params, query: url.searchParams, body: await readBody(request), request });
		}
		throw new Failure(404, `Backend demo belum punya ${request.method} ${path}`);
	}

	const server = createServer((request, response) => {
		const send = (status: number, message: string, code: string | null, data: unknown) => {
			response.writeHead(status, { 'content-type': 'application/json' });
			response.end(
				JSON.stringify({ success: status < 400, status, code, message, errors: null, data })
			);
		};
		if (request.url === '/keadaan') {
			response.writeHead(200, { 'content-type': 'application/json' });
			response.end(JSON.stringify(deviceState()));
			return;
		}
		answer(request).then(
			(data) => send(200, 'OK', null, data ?? null),
			(err: unknown) => {
				if (err instanceof Failure) return send(err.status, err.message, err.code, null);
				console.error('Backend demo gagal', err);
				send(500, 'Backend demo gagal', null, null);
			}
		);
	});
	await new Promise<void>((resolve, reject) => {
		server.once('error', reject).listen(0, '127.0.0.1', resolve);
	});
	server.unref();
	return `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
}
