/**
 *
 * @returns {Farjs_Client_Ui}
 */
function Farjs_Client_Ui() {
	var self = this;

	this.init = function() {
		alert("!");
		var self = this;
		$(document).ready(function() {
			var htmlText = "<div id='Far_JS_Light_Console'>";
			htmlText 	+= "	FarJs";
			htmlText 	+= "	<div id='Far_JS_Light_Console_editBox' contenteditable='true'>:passphrase</div>";
			htmlText 	+= "	<a id='Far_JS_Light_Console_send'>send</a>";
			htmlText 	+= "	<div id='Far_JS_Light_Console_Box'>.</div>";
			htmlText 	+= "	<div class='Far_JS_Light_Console_anchor'>*</div>";
			htmlText 	+= "</div>";
			$(htmlText).insertBefore('body');
			// Attach events
			$('#Far_JS_Light_Console_editBox').keydown(function(event) {
				if(event.keyCode == 13) {
					var consoleMSG = $(this)[0].textContent;
					var h = $('#Far_JS_Light_Console_Box').html();
					$('#Far_JS_Light_Console_Box').html(h + '<br>' + consoleMSG);
					$(this).html('');
					if(self.sysCommand(consoleMSG))
						return;
				}
			});
			
			$('#Far_JS_Light_Console_send').click(function() { self.sendMSG() });


		});

		this.sendMSG = function() {
			var consoleMSG = $('#Far_JS_Light_Console_editBox')[0].textContent;
			var h = $('#Far_JS_Light_Console_Box').html();
			$('#Far_JS_Light_Console_Box').html(h + '<br>' + consoleMSG);
			$('#Far_JS_Light_Console_editBox').html('');
			if(self.sysCommand(consoleMSG))
				return;			
		}
		

		/**
		 * checks if sys command is entered and executes it
		 */
		this.sysCommand = function(msg) {
			if(typeof msg === 'object' || typeof msg == 'undefined')
				return false;
			var self = this;
		    var patt1 = /^:/i;
		    var result = msg.match(patt1);
		    if(result == ':') {

		    	var msg_parts = msg.split(' ');
		    	switch(msg_parts[0]) {
		    		case ':passphrase':
		    			//this.msgToServer('console_use_passphrase', msg_parts[1]);

		    			FarJS_drawDomTree.sendPassphrase(msg_parts[1]);
						window.setTimeout(function() { $('#Far_JS_Light_Console').addClass('Far_JS_small'); }, 2000);

		    			break;
		    	}

		    	return true;
		    }
		    return false;
		}

	}
}


