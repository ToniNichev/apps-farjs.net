// #########################################################
// FarJS Server  2.0
//
// Unified HTTP/HTTPS server with Socket.IO relay
// Configure via environment variables or .env file
// #########################################################

'use strict';

var http = require('http');
var https = require('https');
var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var querystring = require('querystring');
var urlModule = require('url');

var STATIC_ROOT = __dirname;
var MIME = {
    '.html': 'text/html; charset=utf-8',
    '.htm':  'text/html; charset=utf-8',
    '.css':  'text/css',
    '.js':   'application/javascript',
    '.json': 'application/json',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif':  'image/gif',
    '.svg':  'image/svg+xml',
    '.ico':  'image/x-icon',
    '.txt':  'text/plain',
    '.xml':  'application/xml',
    '.woff': 'font/woff',
    '.woff2':'font/woff2',
    '.ttf':  'font/ttf',
    '.map':  'application/json',
};

// --------------- Configuration ---------------

var PORT = process.env.FARJS_PORT || 1337;
var USE_SSL = process.env.FARJS_SSL === 'true';
var SSL_KEY_PATH = process.env.FARJS_SSL_KEY || '/etc/letsencrypt/live/farjs.net/privkey.pem';
var SSL_CERT_PATH = process.env.FARJS_SSL_CERT || '/etc/letsencrypt/live/farjs.net/fullchain.pem';
var TOKEN_SECRET = 'akslgfawer';
var TOKEN_SUFFIX = '11384';
var TOKEN_TTL = 3600; // seconds — generous for mobile form fill

// --------------- State ---------------

var clients = {};
var passphrases = {};

// --------------- Server Setup ---------------

var server;

if (USE_SSL) {
    var options;
    try {
        options = {
            key: fs.readFileSync(SSL_KEY_PATH),
            cert: fs.readFileSync(SSL_CERT_PATH)
        };
    } catch (err) {
        console.error('[FarJS] Failed to read SSL certificates:', err.message);
        console.error('[FarJS] Paths checked: key=' + SSL_KEY_PATH + ', cert=' + SSL_CERT_PATH);
        process.exit(1);
    }
    server = https.createServer(options, requestHandler).listen(PORT);
    console.log('[FarJS] HTTPS server listening on port ' + PORT);
} else {
    server = http.createServer(requestHandler).listen(PORT);
    console.log('[FarJS] HTTP server listening on port ' + PORT);
}

// --------------- Proxy helpers ---------------

function generateToken() {
    var now = Math.floor(Date.now() / 1000);
    var hash = crypto.createHash('md5').update(TOKEN_SECRET + now + TOKEN_SUFFIX).digest('hex');
    return hash + '_' + now;
}

function validateToken(token) {
    if (!token) return false;
    var parts = token.split('_');
    if (parts.length < 2) return false;
    var tokenValue = parts[0];
    var tokenTime = parseInt(parts[1], 10);
    if (isNaN(tokenTime)) return false;
    var now = Math.floor(Date.now() / 1000);
    if (tokenTime + TOKEN_TTL <= now) return 'expired';
    var expected = crypto.createHash('md5').update(TOKEN_SECRET + tokenTime + TOKEN_SUFFIX).digest('hex');
    if (expected !== tokenValue) return 'invalid';
    return true;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function handleProxyRoute(request, response) {
    if (request.method === 'POST') {
        var body = '';
        request.on('data', function(chunk) { body += chunk.toString(); });
        request.on('end', function() {
            var params = querystring.parse(body);
            var targetUrl = params.farjs_url;
            var token = params.farjs_token;

            if (!targetUrl || !token) {
                response.writeHead(302, { 'Location': '/proxy/?farjs_msg=Missing+parameters' });
                response.end();
                return;
            }

            var valid = validateToken(token);
            if (valid === 'expired') {
                response.writeHead(302, { 'Location': '/proxy/?farjs_msg=Token+expired!' });
                response.end();
                return;
            }
            if (valid !== true) {
                response.writeHead(302, { 'Location': '/proxy/?farjs_msg=Invalid+token!' });
                response.end();
                return;
            }

            doProxyUrl(targetUrl, response);
        });
    } else {
        var token = generateToken();
        var qs = urlModule.parse(request.url).query;
        var queryParams = querystring.parse(qs || '');
        var farjsMsg = queryParams.farjs_msg || '';

        var msgBanner = '';
        if (farjsMsg) {
            var msgHtml = escapeHtml(farjsMsg);
            msgBanner = '<div class="msg-banner">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
                msgHtml + '</div>';
        }

        var templatePath = path.join(STATIC_ROOT, 'proxy', 'index.html');
        fs.readFile(templatePath, 'utf8', function(err, html) {
            if (err) {
                response.writeHead(500, { 'Content-Type': 'text/plain' });
                response.end('Error loading proxy page');
                return;
            }
            html = html.replace('{{TOKEN}}', escapeHtml(token)).replace('{{MSG_BANNER}}', msgBanner);
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            response.end(html);
        });
    }
}

function isNextJsPage(html) {
    return /["'(]\/_next\/static\//.test(html) ||
        /id=["']__NEXT_DATA__["']/.test(html) ||
        /self\.__next_f/.test(html);
}

function doProxyUrl(targetUrl, response, redirectCount) {
    if ((redirectCount || 0) > 5) {
        response.writeHead(502, { 'Content-Type': 'text/plain' });
        response.end('Too many redirects');
        return;
    }

    var parsed;
    try {
        parsed = urlModule.parse(targetUrl);
    } catch (e) {
        response.writeHead(400, { 'Content-Type': 'text/plain' });
        response.end('Invalid URL');
        return;
    }

    if (!parsed.hostname) {
        response.writeHead(400, { 'Content-Type': 'text/plain' });
        response.end('Invalid URL');
        return;
    }

    var protocol = parsed.protocol === 'https:' ? https : http;
    var port = parsed.port ? parseInt(parsed.port, 10) : (parsed.protocol === 'https:' ? 443 : 80);

    var reqOptions = {
        hostname: parsed.hostname,
        port: port,
        path: parsed.path || '/',
        method: 'GET',
        headers: {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Encoding': 'identity',
            'Accept-Language': 'en-US,en;q=0.9'
        }
    };

    var req = protocol.request(reqOptions, function(res) {
        // Follow redirects
        if ((res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 303 || res.statusCode === 307 || res.statusCode === 308) && res.headers.location) {
            res.resume();
            var location = res.headers.location;
            if (location.indexOf('//') === 0) location = parsed.protocol + location;
            if (location.indexOf('http') !== 0) location = parsed.protocol + '//' + parsed.host + location;
            doProxyUrl(location, response, (redirectCount || 0) + 1);
            return;
        }

        var chunks = [];
        res.on('data', function(chunk) { chunks.push(chunk); });
        res.on('end', function() {
            var code = Buffer.concat(chunks).toString('utf8');
            var baseUrl = parsed.protocol + '//' + parsed.host;

            // Next.js apps load chunks, API calls and page data from paths
            // starting with "/", which hit farjs.net. When farjs.net answers
            // with its own HTML, Next.js does a full page load of that URL
            // and the visitor lands back on a farjs.net page. Serve those as
            // a snapshot instead: the server-rendered HTML with the page's
            // own scripts removed, and a <base> so images, CSS and links
            // resolve against the real site.
            var snapshot = isNextJsPage(code);
            if (snapshot) {
                code = code.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
                code = code.replace(/<link\b[^>]*\bas=["']?script["']?[^>]*>/gi, '');
                code = code.replace(/<link\b[^>]*\brel=["']?modulepreload["']?[^>]*>/gi, '');
                code = code.replace(/<base\b[^>]*>/gi, '');
                code = code.replace(/<head\b[^>]*>/i, function(m) {
                    return m + '<base href="' + escapeHtml(baseUrl + '/') + '">';
                });
            }

            // Rewrite relative script src to absolute
            code = code.replace(/<script(\s+[^>]*\s+|\s+)src=(['"])(?!https?:|\/\/)(.*?)\2/gi,
                function(m, attrs, q, relPath) {
                    return '<script' + attrs + 'src=' + q + baseUrl + (relPath.charAt(0) === '/' ? '' : '/') + relPath + q;
                });

            // Rewrite relative link href to absolute
            code = code.replace(/<link(\s+[^>]*\s+|\s+)href=(['"])(?!https?:|\/\/)(.*?)\2/gi,
                function(m, attrs, q, relPath) {
                    return '<link' + attrs + 'href=' + q + baseUrl + (relPath.charAt(0) === '/' ? '' : '/') + relPath + q;
                });

            // Inject FarJS before </body>
            var snapshotNote = snapshot
                ? 'SNAPSHOT MODE: this site is a Next.js app, so its own scripts were removed ' +
                  'and you are seeing the server-rendered HTML only. Menus, logins and anything ' +
                  'loaded by the site\'s JavaScript will not work here. Use the FarJS bookmarklet ' +
                  'on the real site to debug the live app. '
                : '';
            var farjsCode = '<script>' +
                'alert("FarJS is loaded! !!! Warning this is not the actual website !!! ' +
                snapshotNote +
                'This is FarJS, the debugging console and it should be used only that way. ' +
                'If you are not sure what you are doing, do not proceed. ' +
                'If you followed link from an email or someone asked you to open this URL ' +
                'you should close the browser immediately. ' +
                'For more info of how to use FarJS visit: https://farjs.net/console/?tab=about");' +
                'base_url = "farjs.net"; base_path = "";' +
                '</script>' +
                '<script src="//farjs.net/bookmarklets/injector_v1.js?v=7"></script>';
            code = code.replace(/<\/body>/i, farjsCode + '\n</body>');

            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            response.end(code);
        });
    });

    req.setTimeout(10000, function() {
        req.destroy();
        if (!response.headersSent) {
            response.writeHead(504, { 'Content-Type': 'text/plain' });
            response.end('Request timed out');
        }
    });

    req.on('error', function(err) {
        if (!response.headersSent) {
            response.writeHead(502, { 'Content-Type': 'text/plain' });
            response.end('Error fetching URL: ' + err.message);
        }
    });

    req.end();
}

// --------------- HTTP Request Handler ---------------

function requestHandler(request, response) {
    var urlPath = request.url.split('?')[0];

    // Handle proxy routes
    if (urlPath === '/proxy' || urlPath === '/proxy/' || urlPath === '/proxy/index.php') {
        return handleProxyRoute(request, response);
    }

    var filePath = path.normalize(path.join(STATIC_ROOT, urlPath));
    if (filePath.indexOf(STATIC_ROOT) !== 0) {
        response.writeHead(403);
        response.end('Forbidden');
        return;
    }

    function serveFile(fp) {
        var ext = path.extname(fp).toLowerCase();
        var contentType = MIME[ext] || 'application/octet-stream';
        fs.readFile(fp, function(err, data) {
            if (err) {
                response.writeHead(404, { 'Content-Type': 'text/plain' });
                response.end('Not found');
                return;
            }
            response.writeHead(200, { 'Content-Type': contentType });
            response.end(data);
        });
    }

    fs.stat(filePath, function(err, stat) {
        if (!err && stat.isDirectory()) {
            if (!urlPath.endsWith('/')) {
                var qs = request.url.indexOf('?') !== -1 ? request.url.slice(request.url.indexOf('?')) : '';
                response.writeHead(301, { 'Location': urlPath + '/' + qs });
                response.end();
                return;
            }
            serveFile(path.join(filePath, 'index.html'));
        } else {
            serveFile(filePath);
        }
    });
}

// --------------- Socket.IO ---------------

var io = require('socket.io').listen(server);

io.sockets.on('connection', function(socket) {
    clients[socket.id] = socket;
    console.log('[FarJS] Client connected: ' + socket.id + ' (total: ' + Object.keys(clients).length + ')');

    var fullMsg = {
        from: 'server',
        to: socket.id,
        type: 'server_send_sosket_id',
        message: socket.id
    };

    if (io.sockets.connected[socket.id]) {
        io.sockets.connected[socket.id].emit('message_to_client', fullMsg);
    }

    socket.on('message_to_server', function(data) {
        if (!data || typeof data !== 'object') {
            console.warn('[FarJS] Invalid message from ' + socket.id);
            return;
        }

        var from    = data.from;
        var to      = data.to;
        var type    = data.type;
        var message = data.message;

        console.log('[FarJS] Message: type=' + type + ' from=' + from);

        switch (type) {
            case 'client_send_passphrase':
                if (message && message.passphrase) {
                    passphrases[message.passphrase] = from;
                    console.log('[FarJS] Passphrase registered for ' + from);
                }
                break;

            case 'console_use_passphrase':
                var clientId = passphrases[message];
                if (clientId && io.sockets.connected[clientId]) {
                    data = {
                        from: null,
                        to: null,
                        type: 'message_to_console',
                        message: ':cnt ' + clientId
                    };
                } else {
                    data = {
                        from: null,
                        to: null,
                        type: 'pairing_error',
                        message: 'Passphrase not found or device not connected. Make sure the device is connected and using the same passphrase.'
                    };
                    console.warn('[FarJS] Passphrase lookup failed for: ' + message);
                }
                if (io.sockets.connected[from]) {
                    io.sockets.connected[from].emit('message_to_client', data);
                }
                return;
        }

        if (to != null && typeof to !== 'undefined' && io.sockets.connected[to]) {
            io.sockets.connected[to].emit('message_to_client', data);
        }
    });

    socket.on('disconnect', function() {
        console.log('[FarJS] Client disconnected: ' + socket.id);

        delete clients[socket.id];

        for (var key in passphrases) {
            if (passphrases[key] === socket.id) {
                delete passphrases[key];
                console.log('[FarJS] Cleaned up passphrase for disconnected client');
            }
        }

        console.log('[FarJS] Remaining clients: ' + Object.keys(clients).length);
    });
});

// --------------- Graceful Shutdown ---------------

process.on('uncaughtException', function(err) {
    console.error('[FarJS] Uncaught exception:', err.message);
    console.error(err.stack);
});

process.on('unhandledRejection', function(reason) {
    console.error('[FarJS] Unhandled rejection:', reason);
});

process.on('SIGTERM', function() {
    console.log('[FarJS] SIGTERM received, shutting down...');
    server.close(function() {
        process.exit(0);
    });
});

process.on('SIGINT', function() {
    console.log('[FarJS] SIGINT received, shutting down...');
    server.close(function() {
        process.exit(0);
    });
});
