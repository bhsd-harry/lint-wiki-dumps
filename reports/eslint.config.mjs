import config, {browser, getOxlintConfig} from '@bhsd/code-standard';

const oxlintConfig = getOxlintConfig(
	[
		{
			ignores: ['data/**/*.js'],
		},
		...config,
		browser,
	],
	'reports',
);

export default oxlintConfig;
