import type {LintConfig} from 'wikilint';

export default {
	fix: false,
	computeEditInfo: false,
	rules: {
		'arg-in-ext': 2,
		'blank-alt': 2,
		'bold-header': 0,
		'format-leakage': 0,
		'fostered-content': 0,
		h1: 0,
		'invalid-gallery': [
			2,
			{
				comment: 0,
				parameter: 0,
			},
		],
		'invalid-imagemap': 0,
		'invalid-invoke': 0,
		'invalid-json': [
			0,
			{
				duplicate: 2,
			},
		],
		'invalid-ref': 0,
		'invalid-url': 2,
		'lonely-apos': 0,
		'lonely-bracket': [
			0,
			{
				extLink: 2,
			},
		],
		'lonely-http': 0,
		'no-arg': 0,
		'no-duplicate': [
			2,
			{
				category: 0,
				id: 0,
				unknownImageParameter: 0,
			},
		],
		'no-ignored': [
			2,
			{
				fragment: 0,
				galleryComment: 0,
				galleryNoImage: 0,
				include: 0,
				nonWordAttributes: 0,
				redirect: 0,
			},
		],
		'obsolete-attr': 0,
		'obsolete-tag': 0,
		'parsing-order': [
			2,
			{
				templateInTable: 0,
			},
		],
		'pipe-like': [
			0,
			{
				double: 2,
			},
		],
		'required-attr': 0,
		'table-layout': 0,
		'tag-like': [
			2,
			{
				disallowed: 0,
				invalid: 0,
			},
		],
		'unclosed-comment': 0,
		'unclosed-quote': 0,
		'unclosed-table': 0,
		'unknown-page': 0,
		'unmatched-tag': 0,
		'unterminated-url': 0,
		'url-encoding': 0,
		'var-anchor': 0,
		'void-ext': 0,
		'invalid-css': [
			2,
			{
				warn: 0,
			},
		],
		'invalid-math': 0,
	},
} as LintConfig;
