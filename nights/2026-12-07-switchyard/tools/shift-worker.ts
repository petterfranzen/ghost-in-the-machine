// One core's worth of shifts; see shifts.ts.
import { parentPort } from 'node:worker_threads';

import { LEGS } from '../src/shift.ts';
import { playShift } from './shifts.ts';
import type { Job } from './shifts.ts';

// To try other strengths without editing: LEG_HP=1,1.2,1.4,1.6,1.8,2 node tools/shifts.ts 40
process.env.LEG_HP?.split(',').forEach((hp, i) => { LEGS[i].hp = Number(hp); });
parentPort?.on('message', (job: Job) => parentPort?.postMessage(playShift(job)));
