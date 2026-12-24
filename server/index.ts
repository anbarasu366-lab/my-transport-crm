import express from 'express';
import path from 'node:path';
import fs from 'node:fs';

const app = express();
const PORT = Number(process.env.PORT || 8080);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'my-transport-crm-cloud', timestamp: new Date().toISOString() });
});

const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`My Transport CRM listening on port ${PORT}`);
});
