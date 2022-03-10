function farjs_messages() {
	this.host = null;
	this.socketID = null;
	this.listenToSocketID = null;
	this.socketio = null;

	this.onServerMsg = null;
	this.onMsgServer = null;

	this.drawDomTree = null;

	this.passphrases = {};

	/**
	 * @param onServerMsg - on message received from server
	 * @param onMsgServer - on message sent to the server
	 */

	this.init = function(onServerMsg, onMsgServer) {
		this.onServerMsg = onServerMsg;
		this.onMsgServer = onMsgServer;
	}

	this.connect = function() {
		var self = this;
		this.socketio = io.connect(this.host + ":1337");

		// server[msg] ==> client
		// receiving message from the server
	    this.socketio.on("message_to_client", function(data) {

	    	var from 	= data["from"];
	    	var to 		= data["to"];
	    	var type 	= data["type"];
	    	var message = data["message"];

	    	switch(type) {
	    		// client, console
	    		// establish the connection to the server and receive the socket UUID
		    	case'server_send_sosket_id':
		    		self.socketID = message;
		    		break;
		    	// client
		    	// client received connection request from console, relyed by the server
		    	case 'handshake':
		    		self.listenToSocketID = message;
		    		self.msgToServer('handshake_confirmed', 'handshake_confirmed');
		    		break;
		    	// console
		    	case 'handshake_confirmed':
		    		break;
		    	case'message_to_console':
		    		break;
		    	case'runtime_jserror':
		    		break;
	    	}

	    	// relay on server message received to the callback function
	    	if(self.onServerMsg != null) {
	    		self.onServerMsg(from, to, type, message);
	    	}
		});

        /**
         * client[msg] ==> server
         * send message to the server or execute
         * system command.
         */
        this.msgToServer = function(type, msg) {
            if(this.sysCommand(msg))
            	return;
        	var fullMsg = {from:    this.socketID,
        				   to: 	    this.listenToSocketID,
        				   type:    type,
        				   message: msg };

        	this.socketio.emit("message_to_server", fullMsg);


        	if(this.onMsgServer != null)
        		self.onMsgServer(msg);
        }

	}


	/**
	 * checks if sys command is entered and executes it
	 */
	this.sysCommand = function(msg) {
		if(msg == '' || typeof msg === 'object' || typeof msg == 'undefined')
			return false;
		//        ^\s*|\n*(.*)
		var self = this;
	    var patt1 = /^:/i;
	    var result = msg.match(patt1);
	    if(result == ':') {

	    	var msg_parts = msg.split(' ');
	    	switch(msg_parts[0]) {
	    		// console is connecting to the client, sending hendshake
	    		case ':cnt':
	    			this.listenToSocketID = msg_parts[1];

	    			this.msgToServer('handshake', this.socketID);
	    			//this.socketio.emit("message_to_server", fullMsg);

	    			break;

	    		case ':passphrase':
	    			this.msgToServer('console_use_passphrase', msg_parts[1]);
	    			break;
	    	}

	    	return true;
	    }
	    return false;
	}

}


/**
 * ===============================
 * Instantiate farjs_messages
 * ===============================
 */

this.farjs_messages = new farjs_messages();
//farjs_messages = new farjs_messages();

//farjs_messages.host =  FarJS_Config.domainOnly;
farjs_messages.host =  FarJS_Config.baseURL;