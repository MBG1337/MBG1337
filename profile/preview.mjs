import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.css': 'text/css; charset=utf-8',
};

function buildPreviewHtml(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const img = (name, mode, width, alt, href = null) => {
    const tag = `<img src="/profile/cards/${name}-${mode}.svg" alt="${alt}" style="width:${width};display:block;" />`;
    return href ? `<a href="${href}" target="_blank" rel="noopener noreferrer" style="display:block;width:${width};">${tag.replace(`style="width:${width};display:block;"`, 'style="width:100%;display:block;"')}</a>` : tag;
  };

  const renderStack = (mode) => `
    <div class="stack">
      ${img('header', mode, '100%', 'Header')}
      ${img('about', mode, '100%', 'About git log')}
      ${img('stack', mode, '100%', 'Tech stack')}
      <div class="row-2">
        ${img('stats', mode, '49%', 'Stats')}
        ${img('languages', mode, '49%', 'Languages')}
      </div>
      ${img('streak', mode, '100%', 'Contribution streak')}
      ${img('projects-heading', mode, '100%', 'Projects heading')}
      <div class="row-2">
        ${img('project-0', mode, '49%', projects[0]?.name || 'Project 1', projects[0]?.url)}
        ${img('project-1', mode, '49%', projects[1]?.name || 'Project 2', projects[1]?.url)}
      </div>
      <div class="row-2">
        ${img('project-2', mode, '49%', projects[2]?.name || 'Project 3', projects[2]?.url)}
        ${img('project-3', mode, '49%', projects[3]?.name || 'Project 4', projects[3]?.url)}
      </div>
      <div class="row-4">
        ${links.map((l, i) => img(`link-${i}`, mode, '23%', l.label, l.url)).join('')}
      </div>
      ${img('footer', mode, '100%', 'Footer')}
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${config.headerName} — Profile README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      background: #0d1117;
      color: #e6edf3;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 24px;
      background: rgba(13, 17, 23, 0.92);
      border-bottom: 1px solid #30363d;
      backdrop-filter: blur(8px);
    }
    .controls { display: flex; gap: 8px; }
    button {
      font: inherit;
      font-size: 12px;
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid #30363d;
      background: #161b22;
      color: #e6edf3;
      cursor: pointer;
    }
    button.active {
      border-color: #2A7AE8;
      background: #102344;
      color: #fff;
    }
    .pane {
      padding: 28px 16px 48px;
      transition: background 0.2s ease;
    }
    .pane.light { background: #ffffff; color: #1f2328; }
    .pane.dark { background: #0d1117; color: #e6edf3; }
    .pane-label {
      max-width: 896px;
      margin: 0 auto 12px;
      font-size: 12px;
      opacity: 0.7;
      display: flex;
      justify-content: space-between;
    }
    .github-readme {
      max-width: 896px;
      margin: 0 auto;
      padding: 32px;
      border-radius: 8px;
    }
    .pane.light .github-readme {
      background: #ffffff;
      border: 1px solid #d0d7de;
    }
    .pane.dark .github-readme {
      background: #0d1117;
      border: 1px solid #30363d;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .row-2 {
      display: flex;
      justify-content: space-between;
      align-items: stretch;
    }
    .row-4 {
      display: flex;
      justify-content: space-between;
      align-items: stretch;
    }
    .hidden { display: none; }
    a { text-decoration: none; }
  </style>
</head>
<body>
  <header class="toolbar">
    <span><strong>${config.headerName}</strong> · GitHub README preview (896px container)</span>
    <div class="controls">
      <button id="btn-both" class="active">Both</button>
      <button id="btn-light">Light</button>
      <button id="btn-dark">Dark</button>
      <button id="btn-reload">Replay animations</button>
    </div>
  </header>

  <section id="pane-light" class="pane light">
    <div class="pane-label">
      <span>LIGHT MODE (prefers-color-scheme: light)</span>
      <span>GitHub README width: 896px</span>
    </div>
    <div class="github-readme">
      ${renderStack('light')}
    </div>
  </section>

  <section id="pane-dark" class="pane dark">
    <div class="pane-label">
      <span>DARK MODE (prefers-color-scheme: dark)</span>
      <span>GitHub README width: 896px</span>
    </div>
    <div class="github-readme">
      ${renderStack('dark')}
    </div>
  </section>

  <script>
    const light = document.getElementById('pane-light');
    const dark = document.getElementById('pane-dark');
    const btns = {
      both: document.getElementById('btn-both'),
      light: document.getElementById('btn-light'),
      dark: document.getElementById('btn-dark'),
    };
    const setMode = (m) => {
      light.classList.toggle('hidden', m === 'dark');
      dark.classList.toggle('hidden', m === 'light');
      Object.entries(btns).forEach(([k, el]) => el.classList.toggle('active', k === m));
    };
    btns.both.onclick = () => setMode('both');
    btns.light.onclick = () => setMode('light');
    btns.dark.onclick = () => setMode('dark');
    document.getElementById('btn-reload').onclick = () => {
      document.querySelectorAll('img').forEach((img) => {
        const base = img.src.split('?')[0];
        img.src = base + '?t=' + Date.now();
      });
    };
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (reqUrl.pathname === '/' || reqUrl.pathname === '/index.html') {
      const config = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));
      const html = buildPreviewHtml(config);
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    const safePath = path.normalize(reqUrl.pathname).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(ROOT, safePath);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch (err) {
    res.writeHead(err.code === 'ENOENT' ? 404 : 500);
    res.end(err.code === 'ENOENT' ? 'Not found' : String(err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Profile README preview running at http://localhost:${PORT}`);
});
