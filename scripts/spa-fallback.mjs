// GitHub Pages serves 404.html for unknown paths, so /app and /t/:id boot the same single-page app.
import { copyFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/404.html');
