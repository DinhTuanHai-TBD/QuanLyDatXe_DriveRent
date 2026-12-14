import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function offlineAndWpPlugin() {
  return {
    name: 'offline-and-wp-plugin',
    closeBundle() {
      const outDir = 'C:/xampp/htdocs/WP/wp-content/themes/driverent-theme';
      const assetsDir = path.join(outDir, 'assets');
      if (!fs.existsSync(assetsDir)) return;

      const jsFiles = fs.readdirSync(assetsDir).filter(f => f.startsWith('index-') && f.endsWith('.js'));
      for (const jsFile of jsFiles) {
        const fullPath = path.join(assetsDir, jsFile);
        let content = fs.readFileSync(fullPath, 'utf8');

        if (content.includes('import.meta')) {
          const baseResolver = `var __driverent_base_url=(function(){if(typeof document!=="undefined"){var s=document.getElementsByTagName("script");for(var i=0;i<s.length;i++){var u=s[i].src;if(u&&u.indexOf("/assets/index-")!==-1){return u.substring(0,u.lastIndexOf("/assets/")+8)}}}return"./assets/"})();\n`;
          content = content.replace(/new URL\((`[^`]+`|'[^']+'|"[^"]+"),\s*import\.meta\.url\)\.href/g, (_match, p1) => {
            const cleanName = p1.replace(/[`'"]/g, '');
            return `(__driverent_base_url + "${cleanName}")`;
          });
          fs.writeFileSync(fullPath, baseResolver + content, 'utf8');
          console.log(`[offline-and-wp-plugin] Transformed ${jsFile} to classic-compatible bundle.`);
        }
      }

      const htmlPath = path.join(outDir, 'index.html');
      if (fs.existsSync(htmlPath)) {
        let html = fs.readFileSync(htmlPath, 'utf8');
        html = html.replace(/<script\s+type="module"\s+crossorigin\s+src="(\.\/assets\/index-[^"]+\.js)"><\/script>/g, '<script defer src="$1"></script>');
        html = html.replace(/<link\s+rel="stylesheet"\s+crossorigin\s+href="(\.\/assets\/index-[^"]+\.css)">/g, '<link rel="stylesheet" href="$1">');
        fs.writeFileSync(htmlPath, html, 'utf8');
        console.log(`[offline-and-wp-plugin] Transformed index.html for direct offline viewing.`);
      }
    }
  };
}

export default defineConfig(() => {
  const isCloudOrNonWindows = Boolean(
    process.env.VERCEL ||
    process.env.CF_PAGES ||
    process.env.NETLIFY ||
    process.env.CI ||
    process.platform !== 'win32'
  );

  return {
    base: isCloudOrNonWindows ? '/' : './',
    plugins: isCloudOrNonWindows
      ? [react(), tailwindcss()]
      : [react(), tailwindcss(), offlineAndWpPlugin()],
    build: {
      outDir: isCloudOrNonWindows
        ? 'dist'
        : 'C:/xampp/htdocs/WP/wp-content/themes/driverent-theme',
      emptyOutDir: isCloudOrNonWindows,
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
