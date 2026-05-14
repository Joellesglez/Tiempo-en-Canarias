// server.js
const express = require('express');
const cors = require('cors');
let fetch;
(async () => { fetch = (await import('node-fetch')).default; })();
const app = express();
app.use(cors());
app.use(express.json());
const PORTS = {
  'TFN': { id: 'ETES', name: 'Santa Cruz de Tenerife' },
  'LPA': { id: 'GCAS', name: 'Las Palmas de Gran Canaria' },
  'ACE': { id: 'LZAR', name: 'Arrecife (Lanzarote)' },
  'FUE': { id: 'FUER', name: 'Morro Jable (Fuerteventura)' },
  'SPC': { id: 'LPSC', name: 'Santa Cruz de La Palma' },
  'GMZ': { id: 'ETES', name: 'Santa Cruz de Tenerife' },
  'VDE': { id: 'ETES', name: 'Santa Cruz de Tenerife' },
  'GRX': { id: 'GCAS', name: 'Las Palmas' }
};
app.get('/api/tides/:islandCode', async (req, res) => {
  const { islandCode } = req.params;
  const days = parseInt(req.query.days) || 7;
  const port = PORTS[islandCode] || PORTS['TFN'];
  try {
    const results = [];
    const now = new Date();
    for (let i = 0; i < days; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const dateStr = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
      const url = `https://ideihm.covam.es/api-ihm/getmarea?request=gettide&id=${port.id}&format=json&date=${dateStr}`;
      const response = await fetch(url, { timeout: 8000 });
      if (!response.ok) throw new Error(`IHM API error: ${response.status}`);
      const data = await response.json();
      const events = [];
      if (data && data.tide) {
        data.tide.forEach(ev => {
          events.push({
            date: ev.fecha || dateStr,
            time: ev.hora,
            height: parseFloat(ev.altura).toFixed(2),
            type: ev.tipo === 'PM' ? 'high' : 'low',
            label: ev.tipo === 'PM' ? 'Pleamar' : 'Bajamar'
          });
        });
      }
      results.push({ date: d.toISOString().split('T')[0], port: port.name, events });
    }
    const lunation = 29.53059;
    const knownNewMoon = new Date('2026-05-27T03:02:00Z');
    const elapsed = (now - knownNewMoon) / 86400000;
    const phase = ((elapsed % lunation) + lunation) % lunation;
    const coef = Math.round(20 + 85 * Math.abs(Math.sin(Math.PI * phase / lunation)));
    const moonNames = ['Luna Nueva','Cuarto Creciente','Luna Llena','Cuarto Menguante'];
    const moonPhase = moonNames[Math.floor((phase / lunation) * 4) % 4];
    res.json({
      island: islandCode,
      port: port.name,
      days: results,
      meta: { coef, moonPhase, moonAge: Math.round(phase), source: 'Instituto Hidrográfico de la Marina — Armada Española' }
    });
  } catch (err) {
    console.error('Error IHM:', err.message);
    res.status(502).json({ error: 'IHM API no disponible', message: err.message });
  }
});
app.get('/api/weather/:lat/:lon', async (req, res) => {
  const { lat, lon } = req.params;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weathercode,precipitation` +
      `&hourly=temperature_2m,weathercode,precipitation_probability` +
      `&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max,sunrise,sunset` +
      `&timezone=Atlantic%2FCanary&forecast_days=7`;
    const r = await fetch(url);
    const data = await r.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
