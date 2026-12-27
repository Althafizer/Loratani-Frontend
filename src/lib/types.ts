export type Role = 'admin' | 'moderator' | 'user';
export type Gender = 'male' | 'female' | 'prefer_not_to_say';

export interface User {
	id: string;
	full_name: string;
	email: string;
	role: Role;
	status: 'active' | 'inactive' | 'banned';
	created_at: string | null;
}

export interface Profile extends User {
	gender: Gender | null;
	birthday: string | null;
	phone_number: string | null;
	address: string | null;
	updated_at: string | null;
}

export interface Period {
	id: string;
	name: string;
	description: string | null;
	/** Tanggal tanam, YYYY-MM-DD. */
	start_date: string;
	/** Perkiraan panen, YYYY-MM-DD. */
	end_date: string;
}

/** Urutan GeoJSON: [bujur, lintang]. */
export type Point = [lng: number, lat: number];

export interface Polygon {
	type: 'Polygon';
	coordinates: Point[][];
}

export interface Zone {
	id: string;
	planting_period_id: string;
	name: string;
	description: string | null;
	wide_m2: number;
	geojson_data: Polygon;
	variety: string;
	/** Nama wilayah; kosong untuk zona yang dibuat sebelum lokasi diminta. */
	provinsi: string;
	kabupaten: string;
	kecamatan: string;
	desa: string;
	harvest_date: string | null;
}

export type Phase = 'vegetatif' | 'generatif' | 'pemasakan';
export type Symptom =
	| 'daun_tua_menguning'
	| 'bercak_coklat'
	| 'daun_jingga_kemerahan'
	| 'ujung_daun_kering'
	| 'tidak_ada_gejala';

/** Data tanah satu pengukuran, diketik petani atau diisi alat di petaknya. */
export interface Soil {
	ph: number;
	humidity: number;
	temperature: number;
	nitrogen: number;
	fosfor: number;
	kalium: number;
}

/** Alat ukur di tiang sawah yang terdaftar di backend. */
export interface DeviceNode {
	id: string;
	name: string;
	description: string | null;
	/** Nomor alat ini di `LORATANI_DEVICE_URL`. */
	simulator_id: number;
}

export interface Recommendation {
	id: string;
	condition_id: string;
	title: string;
	description: string;
	created_at: string;
}

export interface Condition extends Soil {
	id: string;
	zone_id: string;
	/** Alat asal angkanya; kosong bila diketik petani. */
	device_node_id?: string | null;
	/** Tanggal pengukuran, YYYY-MM-DD. */
	input_date: string;
	coordinate: { lat: number; lng: number };
	phase: Phase;
	/** Warna #RRGGBB. */
	leaf_color: string;
	leaf_condition: Symptom[];
	notes: string | null;
	created_at: string;
	updated_at: string;
	recommendations: Recommendation[];
}

/** `belum`: AI belum pernah diminta. `gagal`: permintaan ditolak atau terlalu lama tanpa jawaban. */
export type AiStatus = 'ada' | 'menunggu' | 'gagal' | 'belum';

export type ConditionWithAi = Condition & { ai: AiStatus };
