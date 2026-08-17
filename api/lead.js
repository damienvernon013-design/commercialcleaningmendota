const CRM_ENDPOINT = 'https://thequotemasters.com/crm_api/api.php?action=push_lead';
const INDUSTRY_CODE = 23;
const MAX_FIELD_LENGTH = 500;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

// Best-effort only: resets on cold start and isn't shared across serverless instances.
// Sufficient to blunt casual scripted floods without adding an external dependency.
const rateLimitHits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const hits = (rateLimitHits.get(ip) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  hits.push(now);
  rateLimitHits.set(ip, hits);
  if (rateLimitHits.size > 5000) rateLimitHits.clear();
  return hits.length > RATE_LIMIT_MAX_REQUESTS;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function clean(value) {
  return isNonEmptyString(value) ? value.trim().slice(0, MAX_FIELD_LENGTH) : '';
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : 'unknown';
}

async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://commercialcleaningmendota.com');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (isRateLimited(clientIp(req))) {
    res.status(429).json({ error: 'Too many requests. Please try again in a minute, or call (866) 958-8773.' });
    return;
  }

  const token = process.env.CRM_API_TOKEN;
  if (!token) {
    res.status(500).json({ error: 'Server misconfiguration' });
    return;
  }

  const body = req.body;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  // Honeypot: legitimate browsers never populate this hidden field.
  if (isNonEmptyString(body.website)) {
    res.status(200).json({ success: true });
    return;
  }

  const name = clean(body.name);
  const phone = clean(body.phone).replace(/[^\d]/g, '');
  const company = clean(body.company) || 'Not provided';
  const email = clean(body.email);

  if (!isNonEmptyString(name) || phone.length < 10) {
    res.status(400).json({ error: 'Name and a valid phone number are required.' });
    return;
  }
  if (email && !isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  const [firstName, ...rest] = name.split(' ');
  const lastName = rest.join(' ') || firstName;

  const noteParts = [];
  if (clean(body.facility)) noteParts.push(`Facility type: ${clean(body.facility)}`);
  if (clean(body.sqft)) noteParts.push(`Approx. sq ft: ${clean(body.sqft)}`);
  if (clean(body.frequency)) noteParts.push(`Preferred frequency: ${clean(body.frequency)}`);
  if (clean(body.city)) noteParts.push(`Facility city: ${clean(body.city)}`);
  if (clean(body.message)) noteParts.push(clean(body.message));
  if (clean(body.notes)) noteParts.push(clean(body.notes));
  if (clean(body.source_page)) noteParts.push(`Submitted from: ${clean(body.source_page)}`);

  const payload = {
    zip: '',
    customer: {
      company_name: company,
      first_name: firstName,
      last_name: lastName,
      position: '',
      phone,
      email,
      email2: '',
      address: clean(body.city),
      service_address: clean(body.city),
      notes: noteParts.join(' | ').slice(0, MAX_FIELD_LENGTH),
    },
    industry: INDUSTRY_CODE,
    questions: [],
    appointments: [],
    number_of_quotes: '1',
    utm_source: clean(body.utm_source),
  };

  try {
    const crmResponse = await fetch(CRM_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!crmResponse.ok) {
      res.status(502).json({ error: 'The quote request service is temporarily unavailable. Please call (866) 958-8773.' });
      return;
    }

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(502).json({ error: 'The quote request service is temporarily unavailable. Please call (866) 958-8773.' });
  }
}

handler.config = {
  api: {
    bodyParser: { sizeLimit: '10kb' },
  },
};

module.exports = handler;
