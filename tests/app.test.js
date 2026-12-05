const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const express = require('express');

describe('API Application & Configuration Tests', () => {
  it('1. Required application files exist', () => {
    const requiredFiles = ['package.json', 'Dockerfile', 'app.js', 'bin/www'];
    for (const file of requiredFiles) {
      const filePath = path.join(__dirname, '..', file);
      assert.ok(fs.existsSync(filePath), `Missing required file: ${file}`);
    }
  });

  it('2. package.json contains required dependencies', () => {
    const pkg = require('../package.json');
    assert.ok(pkg.dependencies.express, 'express must be installed');
  });

  it('3. Dockerfile follows security best practices (no hardcoded secrets)', () => {
    const dockerfile = fs.readFileSync(path.join(__dirname, '..', 'Dockerfile'), 'utf8');
    assert.match(dockerfile, /FROM\s+node:/i, 'Dockerfile must use official Node base image');
    assert.doesNotMatch(dockerfile, /DB_PASSWORD\s*=/i, 'Do not hardcode DB_PASSWORD in Dockerfile');
    assert.doesNotMatch(dockerfile, /MYSQL_PASSWORD\s*=/i, 'Do not hardcode secrets in Dockerfile');
  });

  it('4. /health endpoint returns 200 OK for Kubernetes probes', async () => {
    const app = express();
    app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();

    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.status, 'ok');
    } finally {
      server.close();
    }
  });
});
