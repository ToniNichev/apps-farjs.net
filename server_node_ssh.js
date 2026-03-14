// #########################################################
// FarJS Server  1.0
//
// #########################################################

var clients = {};
var passphrases = {};

var https = require('https');
var fs = require('fs');

var options = {
	/*
    key: fs.readFileSync('./privkey.pem'),
    cert: fs.readFileSync('./fullchain.pem')
	*/
};

var options = {
    key: fs.readFileSync('/etc/letsencrypt/live/farjs.net/privkey.pem'),
    cert: fs.readFileSync('/etc/letsencrypt/live/farjs.net/fullchain.pem')
};

/**
 * HTTPS Server
 * serve the JS files
 */
var app = https.createServer(options, function (request, response) {}).listen(1337);


/**
 * Open a socket to the clients
 */
var io = require('socket.io').listen(app);
console.log("Starting ...");

io.sockets.on('connection', function(socket) {
	clients[socket.id] = socket;

	//	Client connected, send connection id
	var fullMsg = {from: 'server', to: socket.id, type:'server_send_sosket_id', message: socket.id };
    //io.sockets.emit("message_to_client", fullMsg);
	io.sockets.connected[socket.id].emit("message_to_client", fullMsg);

	// clent is sending message
    socket.on('message_to_server', function(data) {
    	var from 	= data["from"];
    	var to 	 	= data["to"];
    	var type 	= data["type"];
    	var message = data["message"];
		
		console.log(">>>", type);
    	switch(type) {
    		case 'client_send_passphrase':
    			passphrases[message.passphrase] = from;
    			break;
    		case 'console_use_passphrase':
    			var clientId = passphrases[message];
    			if (clientId && io.sockets.connected[clientId]) {
    				data = {from: null, to: null, type: 'message_to_console', message: ':cnt ' + clientId };
    			} else {
    				data = {from: null, to: null, type: 'pairing_error', message: 'Passphrase not found or device not connected. Make sure the device is connected and using the same passphrase.' };
    			}
    			io.sockets.connected[from].emit("message_to_client", data);
    			break;
    	}
			if(to != null && typeof to != 'undefined' && typeof io.sockets.connected[to] != 'undefined')
				io.sockets.connected[to].emit("message_to_client", data);
    });
});
