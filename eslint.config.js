// Lints the browser scripts (theme and plugin) and the Node tooling. Run: npm run lint:js
import js from '@eslint/js';
import globals from 'globals';

export default [
    { ignores: ['**/assets/vendor/**', 'node_modules/**', '.wp/**', '.wp-tools/**', 'vendor/**'] },
    js.configs.recommended,
    {
        files: ['theme/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'script',
            globals: {
                ...globals.browser,
                // Loaded by WordPress before our scripts (inc/setup.php).
                gsap: 'readonly',
                ScrollTrigger: 'readonly',
                Lenis: 'readonly',
                L: 'readonly',
            },
        },
    },
    {
        files: ['plugin/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'script',
            globals: { ...globals.browser, jQuery: 'readonly', wp: 'readonly' },
        },
    },
    {
        files: ['dev/**/*.mjs', 'tests/**/*.mjs', '*.js'],
        languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: globals.node },
    },
];
