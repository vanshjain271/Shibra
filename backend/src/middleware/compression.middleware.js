/**
 * Zero-Dependency Async Gzip Compression Middleware
 *
 * Cuts JSON/text response sizes by ~70-85% using Node's built-in zlib.
 * Automatically skips:
 * - Already encoded responses (e.g. pre-compressed cache hits)
 * - Small payloads (< 1 KB)
 * - Non-compressible content types (images, PDFs, zip, xlsx)
 * - HEAD / 204 / 304 responses
 */

const zlib = require('zlib');

const MIN_BYTES = 1024;
const COMPRESSIBLE_RE = /json|text|javascript|xml|svg/i;

function gzipMiddleware(req, res, next) {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip') || req.method === 'HEAD') {
    return next();
  }

  const originalSend = res.send.bind(res);

  res.send = function (body) {
    // Skip if headers already sent, already encoded, empty, or stream
    if (
      res.headersSent ||
      res.getHeader('Content-Encoding') ||
      res.statusCode === 204 ||
      res.statusCode === 304 ||
      body === undefined ||
      body === null
    ) {
      return originalSend(body);
    }

    let contentType = res.getHeader('Content-Type');
    if (contentType && !COMPRESSIBLE_RE.test(String(contentType))) {
      return originalSend(body);
    }

    let buffer;
    if (Buffer.isBuffer(body)) {
      buffer = body;
    } else if (typeof body === 'string') {
      buffer = Buffer.from(body, 'utf8');
    } else {
      // Let Express serialize JSON -> send() once, avoiding double-stringify
      return originalSend(body);
    }

    if (buffer.length < MIN_BYTES) {
      return originalSend(body);
    }

    res.vary('Accept-Encoding');
    zlib.gzip(buffer, { level: 4 }, (err, compressed) => {
      if (err || res.headersSent || compressed.length >= buffer.length) {
        if (!res.headersSent) return originalSend(buffer);
        return;
      }
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Length', compressed.length);
      res.end(compressed);
    });

    return res;
  };

  next();
}

module.exports = gzipMiddleware;
