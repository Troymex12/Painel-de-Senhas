const express = require('express');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Mock Data
let currentTicketIndex = 0;
const tickets = [
  { ticketCode: 'PO10', localName: 'Consultório 01' },
  { ticketCode: 'A055', localName: 'Consultório 03' },
  { ticketCode: 'C102', localName: 'Triagem Principal' },
  { ticketCode: 'PO11', localName: 'Consultório 01' },
];

// Automatização: Muda a senha a cada 10 segundos no servidor
setInterval(() => {
  currentTicketIndex = (currentTicketIndex + 1) % tickets.length;
}, 10000);

// Endpoints
app.get('/api/v1/services-panel/alias/:alias', (req, res) => {
  res.json({
    data: {
      serviceId: 1,
      productId: 1,
      name: req.params.alias
    }
  });
});

app.post(['/api/v1/login/login-user', '/api/v1/Auth/Token'], (req, res) => {
  res.json({
    data: {
      token: 'fake-jwt-token',
      refreshToken: 'fake-refresh-token',
      expiryDate: new Date(Date.now() + 3600000).toISOString()
    }
  });
});

app.get('/api/v1/departments', (req, res) => {
  res.json({
    data: [
      { id: 1, description: 'Cardiologia' },
      { id: 2, description: 'Ortopedia' },
      { id: 3, description: 'Pediatria' },
      { id: 4, description: 'Clínico Geral' }
    ]
  });
});

app.get('/api/v1/tickets/current/:deptId', (req, res) => {
  const ticket = { ...tickets[currentTicketIndex] };
  const now = new Date();
  ticket.timestamp = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
  res.json({
    data: ticket
  });
});

app.get('/api/v1/tickets/latest-calls/:deptId', (req, res) => {
  const history = [];
  const baseTime = new Date();

  for (let i = 1; i < 6; i++) {
    const idx = (currentTicketIndex - i + tickets.length) % tickets.length;
    const ticketTime = new Date(baseTime.getTime() - (i * 2 * 60000)); // Simula 2 mins entre chamadas
    const timestamp = ticketTime.getHours().toString().padStart(2, '0') + ':' + ticketTime.getMinutes().toString().padStart(2, '0');

    history.push({
      ...tickets[idx],
      timestamp: timestamp
    });
  }
  res.json({
    data: history
  });
});

app.get('/api/v1/theme', (req, res) => {
  res.json({
    data: {
      primaryColor: '#6366f1',
      primaryLight: '#818cf8',
      primaryDark: '#4f46e5'
    }
  });
});

app.listen(port, () => {
  console.log(`Fake API rodando em http://localhost:${port}`);
});
