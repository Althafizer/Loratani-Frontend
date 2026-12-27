/* eslint-disable @typescript-eslint/no-floating-promises -- test() ditunggu oleh penguji Node */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	checkStep,
	DEVICE_STEPS,
	firstBadStep,
	LAST_STEP,
	stepOf,
	STEPS,
	type ConditionFields
} from './condition-steps.ts';
import { dailySeries, isMeasured, UNMEASURED } from './condition.ts';
import { readConditionForm } from './server/condition-form.ts';
import { SEASON, TODAY } from './test-data.ts';
import type { Condition, Point } from './types.ts';

const corners: Point[] = [
	[107, -6],
	[108, -6],
	[108, -5],
	[107, -5]
];
test('dengan angka dari alat, petani hanya ditanya fase, warna, dan gejala', () => {
	assert.deepEqual(
		DEVICE_STEPS.map((step) => STEPS[step].label),
		['Fase padi', 'Warna daun', 'Gejala daun', 'Catatan']
	);
});

const limits = { start: SEASON.start_date, today: TODAY, corners };
const good: ConditionFields = {
	input_date: TODAY,
	phase: 'vegetatif',
	leaf_color: '#93B43F',
	leaf_condition: ['tidak_ada_gejala'],
	soil: {
		ph: '4,9',
		humidity: '61.8',
		temperature: '28',
		nitrogen: '1200',
		fosfor: '0',
		kalium: '92'
	},
	point: [107.5, -5.5],
	notes: ''
};

/** Jawaban server untuk isian yang sama. */
function serverErrors(fields: ConditionFields) {
	const data = new FormData();
	for (const name of ['input_date', 'phase', 'leaf_color', 'notes'] as const)
		data.set(name, fields[name]);
	for (const symptom of fields.leaf_condition) data.append('leaf_condition', symptom);
	for (const [name, value] of Object.entries(fields.soil)) data.set(name, value);
	data.set('point', JSON.stringify(fields.point));
	return readConditionForm(data, limits).errors;
}

test('pemeriksaan di layar sama dengan pemeriksaan server', () => {
	const soil = (ph: string) => ({ soil: { ...good.soil, ph } });
	const cases: [Partial<ConditionFields>, step: number][] = [
		[{}, -1],
		[{ input_date: '' }, 0],
		[{ input_date: '2026-12-27' }, 0],
		[{ input_date: '2026-11-27' }, 0],
		[{ input_date: SEASON.start_date }, -1],
		[{ phase: '' }, 1],
		[{ leaf_color: '#000000' }, 2],
		[{ leaf_condition: [] }, 3],
		...['', '4,9,1', '1.200', '63', '-1', 'asam', '15'].map(
			(ph): [Partial<ConditionFields>, number] => [soil(ph), 4]
		),
		[soil(' 14 '), -1],
		[{ soil: { ...good.soil, nitrogen: '', fosfor: ' ', kalium: '' } }, -1],
		[{ soil: { ...good.soil, nitrogen: 'banyak' } }, 4],
		[
			{ soil: { ph: '6', humidity: '', temperature: '', nitrogen: '', fosfor: '', kalium: '' } },
			-1
		],
		[{ point: [109, -5.5] }, 5]
	];
	for (const [change, step] of cases) {
		const fields = { ...good, ...change };
		const errors = serverErrors(fields);
		assert.equal(firstBadStep(fields, limits), step, JSON.stringify(change));
		assert.equal(Object.keys(errors).length === 0 ? -1 : stepOf(errors), step);
	}
});

test('angka yang dikosongkan tidak pernah tampil sebagai hasil ukur', () => {
	const data = new FormData();
	for (const [name, value] of Object.entries({ ...good, soil: '', leaf_condition: '' }))
		data.set(name, String(value));
	data.set('leaf_condition', 'tidak_ada_gejala');
	data.set('point', JSON.stringify(good.point));
	for (const [name, value] of Object.entries({
		ph: '6',
		humidity: '60',
		temperature: '28',
		kalium: '92'
	}))
		data.set(name, value);
	const { body } = readConditionForm(data, limits);
	assert.ok(body);
	assert.deepEqual([body.nitrogen, body.fosfor, body.kalium], [UNMEASURED, UNMEASURED, 92]);
	assert.deepEqual([isMeasured('nitrogen', body), isMeasured('kalium', body)], [false, true]);
	const saved = { ...body, input_date: TODAY } as unknown as Condition;
	assert.deepEqual(dailySeries([saved], 'nitrogen'), []);
	assert.equal(dailySeries([saved], 'kalium').length, 1);
	// pH 0 tetap angka sungguhan; hanya yang lain yang boleh kosong.
	assert.equal(isMeasured('ph', { ...body, ph: 0 }), true);
	assert.equal(isMeasured('humidity', { ...body, humidity: UNMEASURED }), false);
});

test('kesalahan server membuka langkah pertama yang salah', () => {
	assert.equal(stepOf({ kalium: 'x', phase: 'y' }), 1);
	assert.equal(stepOf({ kalium: 'x' }), 4);
	assert.equal(stepOf({ entah: 'x' }), LAST_STEP);
	assert.deepEqual(checkStep(LAST_STEP, good, limits), {});
	assert.equal(STEPS.length, 7);
});
