import { createReadStream, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

// Private model, kept outside the repository and never copied into dist/.
const MODEL_FILE = fileURLToPath(
  new URL('../../assets/vehicles/vela-s/vela-s.glb', import.meta.url),
);
const MODEL_URL = '/models/vela-s.glb';

/** Serves the local official model to the development server only. */
function localVehicleModel(): Plugin {
  return {
    name: 'local-vehicle-model',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(MODEL_URL, (_request, response) => {
        if (!existsSync(MODEL_FILE)) {
          response.statusCode = 404;
          response.end();
          return;
        }
        response.setHeader('Content-Type', 'model/gltf-binary');
        createReadStream(MODEL_FILE).pipe(response);
      });
    },
  };
}

// Relative base: the static dist/ must work from any hosting path.
export default defineConfig({
  base: './',
  plugins: [localVehicleModel()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
