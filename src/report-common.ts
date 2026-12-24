import path from 'path';
import fs from 'fs';
import {write, getHash, getTimestamp, MAX} from './common';
import {mkdir} from './util';
import type {LintError} from 'wikilint';

declare type WriteJS = (data: unknown[], file: string, timestamp?: string) => void;

const {argv} = process,
	lang = argv[2]!,
	ruleRecords = new Map<string, Map<string, string>>();

export const wiki: Partial<Record<string, number>> = {};

const [siteDir, writeJS] = ((): [string, WriteJS] => {
	const defaultOutDir = path.join(__dirname, 'reports');
	let [,,, outDir] = argv;
	if (outDir) {
		mkdir(outDir);
		fs.cpSync(defaultOutDir, outDir, {recursive: true, force: true});
	} else {
		outDir = defaultOutDir;
	}
	const dataDir = path.join(outDir, 'data'),
		siteDirInternal = path.join(dataDir, lang),
		writeJSInternal = (data: unknown[], file: string, timestamp?: string): void => {
			write(path.join(dataDir, `${file}.js`), data, timestamp);
		};
	mkdir(dataDir);
	mkdir(siteDirInternal, true);
	mkdir(path.join(siteDirInternal, 'pages'));
	return [siteDirInternal, writeJSInternal];
})();

const compare = (a: string, b: string): number => a.localeCompare(b);

export const writeSummary = (summary: Iterable<string>): void => {
	writeJS([...summary].toSorted(compare), 'index');
};

export const writeArticle = (
	info: (readonly [LintError.Rule, number, number, string, string])[],
	page: string,
	timestamp: Date,
): void => {
	writeJS(info, getHash(lang, page), getTimestamp(timestamp));
};

export const updateRuleRecords = (
	rule: string,
	page: string,
	line: number,
	col: number,
	message: string,
	excerpt: string,
): void => {
	let ruleRecord = new Map<string, string>();
	if (ruleRecords.has(rule)) {
		ruleRecord = ruleRecords.get(rule)!;
	} else {
		ruleRecords.set(rule, ruleRecord);
	}
	ruleRecord.set(
		page,
		`${ruleRecord.get(page) ?? ''}${
			JSON.stringify(
				[page, line, col, message, excerpt.slice(0, MAX * 0.8)],
				null,
				'\t',
			)
		},`,
	);
};

export const writeWiki = (date: Date): void => {
	const timestamp = getTimestamp(date);
	for (const [rule, ruleRecord] of ruleRecords) {
		const pages = [...ruleRecord.keys()].toSorted(compare),
			batches = Math.ceil(pages.length / 200);
		for (let i = 0; i < batches; i++) {
			const stream = fs.createWriteStream(`${path.join(siteDir, `${rule}-${i}`)}.js`);
			stream.write('globalThis.data={"articles":[');
			let first = true;
			for (let j = i * 200; j < (i + 1) * 200; j++) {
				const page = pages[j];
				if (!page) {
					break;
				} else if (first) {
					first = false;
				} else {
					stream.write(',');
				}
				stream.write(ruleRecord.get(page)!.slice(0, -1));
			}
			stream.write(`],batches:${batches},timestamp:"${timestamp}"}`);
			stream.end();
		}
	}
	writeJS(Object.entries(wiki).toSorted(([a], [b]) => a.localeCompare(b)), path.join(lang, 'index'), timestamp);
};
