import {jsDoc, node, reDoS, extend, getOxlintConfig} from '@bhsd/code-standard';

const config = getOxlintConfig(extend(
	jsDoc,
	...node,
	...reDoS,
	{
		ignores: [
			'*.js',
			'results/*.json',
		],
	},
	{
		rules: {
			'no-underscore-dangle': [
				2,
				{
					allow: [
						'_',
						'_preserveAll',
					],
					enforceInMethodNames: true,
					enforceInClassFields: true,
					allowInArrayDestructuring: false,
					allowInObjectDestructuring: false,
					allowFunctionParams: false,
				},
			],
		},
	},
	{
		files: ['src/*.ts'],
		rules: {
			'unicorn/no-top-level-side-effects': 0,
		},
	},
));

export default config;
