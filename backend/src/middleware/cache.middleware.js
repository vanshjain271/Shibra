/**
 * High-Performance Bounded In-Memory Cache Middleware
 *
 * Designed specifically for low-RAM (512MB) Node.js servers:
 * - Bounded LRU cache (entry count + approximate byte budget) to prevent OOM
 * - Zero deep-cloning: stores pre-serialized UTF-8 JSON + gzip buffers
 * - ETag / 304 Not Modified support to save bandwidth
 * - In-flight request coalescing (prevents cache stampedes)
 * - Namespace-based targeted invalidation on writes
 */

const crypto = require('crypto');
const zlib = require('zlib');

const MAX_ENTRIES = 250;
const MAX_BYTES = 16 * 1024 * 1024; // 16 MB hard cap for 150 MB V8 heap
const GZIP_MIN_BYTES = 1024;

// Map preserves insertion order for O(1) LRU eviction
const store = new Map();
// namespace -> Set<cacheKey>
const namespaces = new Map();
// cacheKey -> Array<(entry) => void> for in-flight coalescing
const inFlight = new Map();

let currentBytes = 0;
let stats = { hits: 0, misses: 0, coalesced: 0, evictions: 0, invalidations: 0 };

function makeEtag(buf) {
  const hash = crypto.createHash('sha1').update(buf).digest('base64url').slice(0, 10);
  return `W/"${buf.length}-${hash}"`;
}

function removeEntry(key) {
  const entry = store.get(key);
  if (!entry) return;
  store.delete(key);
  currentBytes -= entry.byteSize;
  const nsSet = namespaces.get(entry.namespace);
  if (nsSet) {
    nsSet.delete(key);
    if (nsSet.size === 0) namespaces.delete(entry.namespace);
  }
}

function setEntry(key, namespace, entry) {
  if (entry.byteSize > MAX_BYTES / 4) {
    // Skip caching single giant responses (> 4 MB) to protect heap
    return;
  }

  if (store.has(key)) {
    removeEntry(key);
  }

  // Evict oldest LRU entries until within budget
  while (
    store.size >= MAX_ENTRIES ||
    (currentBytes + entry.byteSize > MAX_BYTES && store.size > 0)
  ) {
    const oldestKey = store.keys().next().value;
    removeEntry(oldestKey);
    stats.evictions += 1;
  }

  store.set(key, entry);
  currentBytes += entry.byteSize;

  let nsSet = namespaces.get(namespace);
  if (!nsSet) {
    nsSet = new Set();
    namespaces.set(namespace, nsSet);
  }
  nsSet.add(key);
}

function getEntry(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    removeEntry(key);
    return null;
  }
  // Refresh LRU order
  store.delete(key);
  store.set(key, entry);
  return entry;
}

function sendCached(req, res, entry, cacheStatus, cacheControl) {
  res.setHeader('X-Cache', cacheStatus);
  res.setHeader('ETag', entry.etag);
  res.vary('Accept-Encoding');
  if (cacheControl) {
    res.setHeader('Cache-Control', cacheControl);
  }

  const ifNoneMatch = req.headers['if-none-match'];
  if (ifNoneMatch && ifNoneMatch === entry.etag) {
    return res.status(304).end();
  }

  res.setHeader('Content-Type', entry.contentType || 'application/json; charset=utf-8');
  res.status(entry.statusCode || 200);

  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (entry.gzip && acceptEncoding.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Length', entry.gzip.length);
    return res.end(entry.gzip);
  }

  res.setHeader('Content-Length', entry.raw.length);
  return res.end(entry.raw);
}

function normalizeCacheKey(req, namespace) {
  // Sort query params so ?a=1&b=2 and ?b=2&a=1 share the same key
  const [pathname, rawQuery] = req.originalUrl.split('?');
  if (!rawQuery) return `${namespace}:${pathname}`;
  const params = new URLSearchParams(rawQuery);
  params.sort();
  return `${namespace}:${pathname}?${params.toString()}`;
}

/**
 * Create a route-level caching middleware.
 *
 * @param {Object} opts
 * @param {string} opts.namespace - Logical group for targeted invalidation (e.g. 'products')
 * @param {number} [opts.ttl=60] - TTL in seconds
 * @param {string} [opts.cacheControl] - Optional HTTP Cache-Control header
 */
function cacheResponse({ namespace = 'default', ttl = 60, cacheControl = null } = {}) {
  const ttlMs = ttl * 1000;

  return (req, res, next) => {
    if (req.method !== 'GET') return next();

    const key = normalizeCacheKey(req, namespace);
    const cached = getEntry(key);
    if (cached) {
      stats.hits += 1;
      return sendCached(req, res, cached, 'HIT', cacheControl);
    }

    // Coalesce concurrent identical requests to avoid DB stampede
    if (inFlight.has(key)) {
      stats.coalesced += 1;
      inFlight.get(key).push((entry) => {
        if (res.headersSent) return;
        if (entry) {
          return sendCached(req, res, entry, 'HIT-COALESCED', cacheControl);
        }
        next();
      });
      return;
    }

    stats.misses += 1;
    const waiters = [];
    inFlight.set(key, waiters);

    const resolveWaiters = (entry) => {
      inFlight.delete(key);
      for (const cb of waiters) {
        try {
          cb(entry);
        } catch (_) {
          // Ignore closed connections
        }
      }
    };

    // Guard against aborted/closed responses leaving inFlight stuck
    let settled = false;
    const settle = (entry) => {
      if (settled) return;
      settled = true;
      resolveWaiters(entry);
    };

    res.once('close', () => settle(null));

    const originalJson = res.json.bind(res);
    res.json = function (body) {
      if (cacheControl && !res.getHeader('Cache-Control')) {
        res.setHeader('Cache-Control', cacheControl);
      }

      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          const jsonStr = JSON.stringify(body);
          const raw = Buffer.from(jsonStr, 'utf8');
          const etag = makeEtag(raw);
          const entry = {
            namespace,
            raw,
            gzip: null,
            etag,
            byteSize: raw.length,
            statusCode: res.statusCode,
            contentType: 'application/json; charset=utf-8',
            expiresAt: Date.now() + ttlMs,
          };

          // Compress asynchronously after storing so first caller isn't stalled
          setEntry(key, namespace, entry);
          if (raw.length >= GZIP_MIN_BYTES) {
            zlib.gzip(raw, { level: 4 }, (err, compressed) => {
              if (!err && compressed && store.get(key) === entry) {
                if (currentBytes + compressed.length <= MAX_BYTES) {
                  entry.gzip = compressed;
                  entry.byteSize += compressed.length;
                  currentBytes += compressed.length;
                }
              }
            });
          }

          settle(entry);
          return sendCached(req, res, entry, 'MISS', cacheControl);
        } catch (err) {
          settle(null);
          return originalJson(body);
        }
      }

      settle(null);
      res.setHeader('X-Cache', 'BYPASS');
      return originalJson(body);
    };

    next();
  };
}

/**
 * Invalidate one or more namespaces immediately.
 * If called with no arguments, clears the entire cache.
 */
function invalidateNamespaces(...targetNamespaces) {
  if (targetNamespaces.length === 0) {
    store.clear();
    namespaces.clear();
    currentBytes = 0;
    stats.invalidations += 1;
    return;
  }

  for (const ns of targetNamespaces) {
    const nsSet = namespaces.get(ns);
    if (!nsSet) continue;
    for (const key of Array.from(nsSet)) {
      removeEntry(key);
    }
    namespaces.delete(ns);
    stats.invalidations += 1;
  }
}

/**
 * Middleware: invalidates specified namespaces only after a successful write response.
 */
function clearOnSuccess(...targetNamespaces) {
  return (req, res, next) => {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        invalidateNamespaces(...targetNamespaces);
      }
    });
    next();
  };
}

/**
 * Periodic cleanup of expired entries so RAM stays lean.
 */
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now > entry.expiresAt) {
      removeEntry(key);
    }
  }
}, 60 * 1000);
if (cleanupTimer.unref) cleanupTimer.unref();

function getCacheStats() {
  const total = stats.hits + stats.coalesced + stats.misses;
  return {
    ...stats,
    entries: store.size,
    namespaces: namespaces.size,
    memoryKB: Math.round(currentBytes / 1024),
    maxMemoryKB: Math.round(MAX_BYTES / 1024),
    hitRate: total > 0 ? `${Math.round(((stats.hits + stats.coalesced) / total) * 100)}%` : '0%',
  };
}

// Backwards-compatible default exports
const apiCache = cacheResponse({
  namespace: 'general',
  ttl: 120,
  cacheControl: 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
});

const clearCache = (req, res, next) => {
  invalidateNamespaces();
  next();
};

module.exports = {
  apiCache,
  clearCache,
  cacheResponse,
  invalidateNamespaces,
  clearOnSuccess,
  getCacheStats,
};
