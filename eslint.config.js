import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const renderingLibraries = ['@babylonjs/*', 'babylonjs', 'babylonjs-*'];

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/node_modules/**',
      'assets/**',
      'tools/**',
      'docs/**',
      'stories/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // The driving engine knows neither rendering libraries, nor the browser, nor any application.
    files: ['packages/driving-engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: renderingLibraries,
              message: 'The engine must not depend on a rendering library.',
            },
            {
              group: ['@yamba/car-simulator', '**/apps/**'],
              message: 'The engine must not depend on an application.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'The engine must run without a browser.' },
        { name: 'document', message: 'The engine must run without a browser.' },
        { name: 'navigator', message: 'The engine must run without a browser.' },
        { name: 'requestAnimationFrame', message: 'The engine must not drive the render loop.' },
      ],
    },
  },
  {
    // Applications consume the engine through its public package entry only.
    files: ['apps/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/packages/driving-engine/**', '**/driving-engine/src/**'],
              message: 'Import the engine through @yamba/driving-engine.',
            },
          ],
        },
      ],
    },
  },
);
