import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import shortid from 'shortid';
import validator from 'validator';

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

// In-memory storage (data will reset when server restarts)
const urls = [];

app.post('/api/shorten', async (req, res) => {
  try {
    const { originalUrl } = req.body;
    
    if (!originalUrl?.trim()) {
      return res.status(400).json({ error: 'URL is required' });
    }

    let urlToCheck = originalUrl;
    if (!urlToCheck.startsWith('http')) {
      urlToCheck = 'http://' + urlToCheck;
    }

    if (!validator.isURL(urlToCheck)) {
      return res.status(400).json({ error: 'Invalid URL' });
    }

    // Check if exists
    let existing = urls.find(u => u.originalUrl === urlToCheck);
    if (existing) {
      return res.json({
        originalUrl: existing.originalUrl,
        shortId: existing.shortId,
        shortUrl: `http://localhost:5000/${existing.shortId}`,
        clicks: existing.clicks
      });
    }

    // Create new
    const shortId = shortid.generate();
    const newUrl = {
      originalUrl: urlToCheck,
      shortId,
      clicks: 0,
      createdAt: new Date()
    };
    
    urls.push(newUrl);

    res.json({
      originalUrl: newUrl.originalUrl,
      shortId: newUrl.shortId,
      shortUrl: `http://localhost:5000/${newUrl.shortId}`,
      clicks: newUrl.clicks
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/urls', (req, res) => {
  const formattedUrls = urls.map(url => ({
    originalUrl: url.originalUrl,
    shortId: url.shortId,
    shortUrl: `http://localhost:5000/${url.shortId}`,
    clicks: url.clicks,
    createdAt: url.createdAt
  }));
  res.json(formattedUrls.sort((a, b) => b.createdAt - a.createdAt));
});

app.get('/:shortId', (req, res) => {
  const url = urls.find(u => u.shortId === req.params.shortId);
  if (url) {
    url.clicks += 1;
    return res.redirect(url.originalUrl);
  }
  res.status(404).send('URL not found');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT} (in-memory mode)`));