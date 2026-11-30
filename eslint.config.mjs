import globals from 'globals';

const withoutNode = Object.fromEntries(Object.keys(globals.node).map(name => [name, 'off']));

export default [
  {
    name: 'maintained-javascript',
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.nodeBuiltin },
    rules: {
      'no-undef': 'error',
      'no-dupe-args': 'error',
      'no-dupe-keys': 'error',
      'no-redeclare': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'no-async-promise-executor': 'error',
      'no-constant-binary-expression': 'error',
    },
  },
  {
    name: 'browser-and-preview',
    files: ['public/**/*.{js,mjs}', 'docs/**/*.js', 'avatar_templates/preview/**/*.{js,mjs}',
      'tools/group-chat-lab/app.js', 'tools/group-chat-lab/house-ui.js', '**/*.inline.js', '**/*.inline-*.mjs'],
    languageOptions: { globals: { ...withoutNode, ...globals.browser } },
  },
  {
    name: 'classic-inline-scripts',
    files: ['**/*.inline.js'],
    languageOptions: { sourceType: 'script' },
  },
  {
    name: 'commonjs-preloads',
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    // Renderer tests explicitly supply browser capabilities in their Node harness.
    name: 'test-harnesses',
    files: ['**/*.test.{js,mjs,cjs}'],
    languageOptions: { globals: { ...globals.nodeBuiltin, ...globals.browser } },
  },
];
