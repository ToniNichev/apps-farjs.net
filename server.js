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

// --------------- Configuration ---------------

var PORT = process.env.FARJS_PORT || 1337;
var USE_SSL = process.env.FARJS_SSL === 'true';
var SSL_KEY_PATH = process.env.FARJS_SSL_KEY || '/etc/letsencrypt/live/farjs.net/privkey.pem';
var SSL_CERT_PATH = process.env.FARJS_SSL_CERT || '/etc/letsencrypt/live/farjs.net/fullchain.pem';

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

function requestHandler(request, response) {
    response.writeHead(200, { 'Content-Type': 'text/plain' });
    response.end('FarJS relay server\n');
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

        // Clean up any passphrases associated with this socket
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
