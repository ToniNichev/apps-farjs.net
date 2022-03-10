/*
 * FarJS Client  1.0 
 * requires:
 * 	libraries: drawDomTree, farjs_messages
 * 
 * !!! Retired! Use /bookmarklets/injetor_v1.js instead !!!
 */


function _farJS() {
	this.drawDomTree = new DrawDomTree_Client();
	
	this.init = function(_remoteConnectionInstance) {
		var self = this;
		this.drawDomTree.init(_remoteConnectionInstance, function() {}, function() {} );			
	}
		
	/**
	 * 
	 */
	this.msgToServer = function(type, msg) {
		farjs_messages.msgToServer(type, msg);
	}
	
}


/**
 * Begin the initialization process
 */

//farjs_messages.connect();

var farJS = new _farJS();
farJS.init(farjs_messages);
