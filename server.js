const express = require('express');
const govee = require('./govee');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// API Routes
app.post('/api/power', async (req, res) => {
  try {
    const { on } = req.body;
    await govee.turnLight(on);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/brightness', async (req, res) => {
  try {
    const { value } = req.body;
    await govee.setBrightness(value);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/color', async (req, res) => {
  try {
    const { r, g, b } = req.body;
    await govee.setColor(r, g, b);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/status', async (req, res) => {
  try {
    await govee.getStatus();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/panels', async (req, res) => {
  try {
    const { colors } = req.body;

    if (!Array.isArray(colors) || colors.length !== 81) {
      return res.status(400).json({
        error: 'Expected array of 81 colors'
      });
    }

    await govee.setPanels(colors);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Govee controller running at http://localhost:${PORT}`);
  console.log(`Using UDP broadcast to control Govee lights on local network`);
});
