import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    // Los archivos comparten una base de datos: se ejecutan de a uno.
    fileParallelism: false,
  },
});
