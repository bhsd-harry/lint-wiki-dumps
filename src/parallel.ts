import cluster from 'cluster';
import fs from 'fs';
import path from 'path';
import os from 'os';
import {green, red} from '@bhsd/nodejs';
import {
	init,
	getResultDir,
	getTempPath,
	getWriteStream,
	getDate,
	isArticle,
	replaceTilde,
	reading,
	normalize,
	filter,
} from './util';
import {getXmlStream} from './xml';
import {Processor} from './processor';
import type {Worker as NodeWorker} from 'cluster';

const [,, site, dir, temp, refresh] = process.argv,
	resultDir = getResultDir(temp),
	target = normalize(site!);

if (cluster.isPrimary) {
	init(resultDir);
	const tempFiles: string[] = [];
	for (const file of fs.readdirSync(resultDir)) {
		if (!file.startsWith(`${target}-p`) || !file.endsWith('.json')) {
			continue;
		}
		const oldName = path.join(resultDir, file),
			newName = path.join(resultDir, `temp${file.slice(target.length)}`);
		reading(oldName);
		tempFiles.push(newName);
		fs.renameSync(oldName, newName);
	}
	const dumpDir = replaceTilde(dir!),
		pattern = new RegExp(String.raw`^${target}wiki-latest-pages-articles\d.+\.bz2$`, 'u'),
		files = filter(fs.readdirSync(dumpDir).filter(file => pattern.test(file)))
			.map(file => {
				const filePath = path.join(dumpDir, file);
				return [filePath, fs.statSync(filePath).size] as const;
			})
			.toSorted(([, a], [, b]) => b - a),
		workers = Array.from({length: Math.min(os.availableParallelism(), files.length)}, () => cluster.fork()),
		assigned = new Map<number, string>();
	let i = 0,
		n = 0,
		f = 0,
		m = 0;
	const getListener = (worker: NodeWorker) => ([count, failed, total]: [number, number, number]): void => {
			n += count;
			f += failed;
			m += total;
			if (i < files.length) {
				const [next] = files[i]!;
				assigned.set(worker.id, next);
				worker.send(next);
				i++;
			} else {
				worker.disconnect();
			}
		},
		getExitListener = (worker: NodeWorker) => (code: number, signal: string): void => {
			if (worker.exitedAfterDisconnect) {
				return;
			}
			console.error(red(`Worker exited unexpectedly (code=${code}, signal=${signal}) while processing ${
				assigned.get(worker.id)
			}`));
			process.exitCode = 1;
		};
	console.time('parse');
	for (; i < workers.length; i++) {
		const worker = workers[i]!;
		worker.on('exit', getExitListener(worker));
		worker.on('message', getListener(worker));
		const [first] = files[i]!;
		assigned.set(worker.id, first);
		worker.send(first);
	}
	process.on('exit', code => {
		console.timeEnd('parse');
		console.log(green(`Parsed ${n.toLocaleString()} / ${m.toLocaleString()} pages in total`));
		if (f) {
			console.error(red(`${f.toLocaleString()} pages in total failed to parse`));
		}
		if (code === 0) {
			for (const file of tempFiles) {
				fs.unlinkSync(file);
			}
		} else {
			console.error(red(`Process exited with code ${code}`));
		}
	});
} else {
	const getStartEnd = (f: string): [number, number] => {
		const p2 = f.lastIndexOf('p');
		return [Number(f.slice(6, p2)), Number(f.slice(p2 + 1, -5))];
	};
	const tempFiles = fs.readdirSync(resultDir)
			.filter(file => file.startsWith('temp-p') && file.endsWith('.json')),
		ranges = tempFiles.map(getStartEnd),
		max = Math.max(...ranges.map(([, end]) => end));
	let start: number | undefined,
		end: number | undefined,
		last: Date | undefined,
		data: string | undefined;
	process.on('message', (file: string) => {
		const filename = `${target}${file.slice(file.lastIndexOf('-'), -4)}.json`,
			tempPath = getTempPath(filename),
			results = getWriteStream(tempPath, () => {
				fs.renameSync(tempPath, path.join(resultDir, filename));
				process.send!([processor.parsed, processor.failed, processor.total]);
			}),
			processor = new Processor(site!, results, refresh);

		const stop = (): void => {
			processor.stop(`parse ${file}`, ` from ${file}`);
		};

		const lint = ($text: string, title: string, date: Date, retry = 0): boolean => {
			try {
				processor.lint($text, title, date, last, data!);
				return true;
			} catch (e) {
				if (e instanceof RangeError && e.message === 'Maximum heap size exceeded') {
					if (retry === 0) {
						stream.pause();
					} else if (retry > 5) {
						processor.error(e, title);
						return true;
					}
					setTimeout(() => {
						if (lint($text, title, date, retry + 1)) {
							stream.resume();
						}
					}, 1e4);
					return false;
				}
				throw e;
			}
		};

		console.time(`parse ${file}`);
		const stream = getXmlStream(
			file,
			stop,
			({title, ns, id, revision: {model, timestamp, text}}) => {
				if (isArticle(text, ns, model)) {
					if (start === undefined || end === undefined || id < start || id > end) {
						const cur = id <= max && ranges.findIndex(([a, b]) => a <= id && b >= id);
						if (cur === false || cur === -1) {
							start = undefined;
							end = undefined;
							last = undefined;
						} else {
							[start, end] = ranges[cur]!;
							data = fs.readFileSync(path.join(resultDir, tempFiles[cur]!), 'utf8');
							last = getDate(data);
						}
					}
					lint(text, title, timestamp);
				}
			},
			results,
		);
	});
}
