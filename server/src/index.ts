import app from './app.js';

const port = Number(process.env.PORT ?? 4100);
app.listen(port, () => console.log(`Hire-ish API on http://localhost:${port}`));
