const express = require('express');
const { execFile } = require('child_process');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let products = [
  { id: 'KB-75', name: 'RetroByte 75% Mechanical Keyboard', price: 145.00, stock: 12, category: 'Keyboards' },
  { id: 'MS-01', name: 'ErgoTrack Wireless Trackball', price: 65.00, stock: 20, category: 'Peripherals' },
  { id: 'DK-99', name: 'USB-C Cyberpunk Macro Pad', price: 49.50, stock: 15, category: 'Accessories' },
  { id: 'MN-34', name: '34" Ultrawide IPS Monitor', price: 320.00, stock: 5, category: 'Displays' },
  { id: 'CB-02', name: 'Coiled Aviator Keyboard Cable', price: 28.00, stock: 30, category: 'Accessories' }
];

app.get('/api/products', (req, res) => {
  res.json(products);
});

app.post('/api/checkout', (req, res) => {
  const { cart } = req.body;

  if (!cart || !Array.isArray(cart) || cart.length === 0) {
    return res.status(400).json({ status: 'ERROR', message: 'Cart is empty.' });
  }

  const cobolArgs = [];
  for (const item of cart) {
    const product = products.find(p => p.id === item.id);
    if (!product) {
      return res.status(404).json({ status: 'ERROR', message: `Product ${item.id} not found.` });
    }
    cobolArgs.push(`${product.id},${product.price.toFixed(2)},${product.stock},${item.quantity}`);
  }

  const payloadString = cobolArgs.join(';');
  const cobolBinary = path.join(__dirname, 'cobol', 'order_processor');

  execFile(cobolBinary, [payloadString], (error, stdout, stderr) => {
    if (error) {
      console.error('COBOL Execution Error:', stderr || error);
      return res.status(500).json({ status: 'ERROR', message: 'COBOL backend execution failed.' });
    }

    const rawOutput = stdout.trim();
    const parsed = {};
    rawOutput.split('|').forEach(pair => {
      const [key, value] = pair.split('=');
      parsed[key] = value;
    });

    if (parsed.STATUS === 'ERROR') {
      return res.status(400).json({
        status: 'ERROR',
        message: parsed.MESSAGE,
        rawCobolOutput: rawOutput
      });
    }

    cart.forEach(item => {
      const product = products.find(p => p.id === item.id);
      if (product) product.stock -= item.quantity;
    });

    res.json({
      status: 'SUCCESS',
      subtotal: parseFloat(parsed.SUBTOTAL),
      discount: parseFloat(parsed.DISCOUNT),
      tax: parseFloat(parsed.TAX),
      total: parseFloat(parsed.TOTAL),
      rawCobolOutput: rawOutput
    });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`RetroByte Store running on http://localhost:${PORT}`);
});
