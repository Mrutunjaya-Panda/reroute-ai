import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // All integration files share one disposable replica set. Keep races inside
    // each test concurrent, but finish database teardown before the next file.
    fileParallelism: false,
    include: ['test/**/*.test.js'],
  },
});
