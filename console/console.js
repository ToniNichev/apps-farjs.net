        	/**
        	 * Text buffer to store last enttered console commands
        	 */
			var textBuffer = {data:[],
			                  pos:0,
			                  getPreviousText: function() {
			                    this.pos = this.pos == 0 ? 0 :  this.pos-1;
			                    var result = this.data[this.pos];
			                    return result;
			                  },
			                  getNextText: function() {
			                     this.pos = this.pos == this.data.length-1 ? this.pos :  this.pos+1;
			                     var result = this.data[this.pos];
			                     return result;
			                  },
			                  setText: function(txt) {
			                	if(typeof this.data[this.pos] == 'undefined')
			                		this.data.push(txt);
			                	else
			                		this.data[this.pos] = txt
								this.pos ++;
			                  }
			};

			/**
        	 * Init Draw Dom Tree
        	 */
			var drawDomTree = new DrawDomTree_Console();
        	drawDomTree.init(farjs_messages,
        					/**
        					 * On Message received from the server
        					 */
        					function(from, to, type, msg) {
        						//alert(msg)
        					},
        					/**
        					 * On message sent to the server
        					 */
        					function(from, to, type, msg) {
        						//alert("!!!!!")
        					}

        	);

        	/**
        	 * Instantiate the html syntax highlighting
        	 */
        	var colorCode = new MotleyColorize();

			/**
			 * Sends message to the client
			 */
            function sendMessage(msgText) {
            	var msg = msgText!=null ? msgText : document.getElementById("message_input").value;
                $('#message_input').val('');
                var cmdSpan = $('<span class="msg_console_command"/>').text(msg);
                $('#msglog').append($('<br>')).append(cmdSpan);
                // scroll to the bottom
                $('#msglog').scrollTop($('#msglog').prop('scrollHeight'));
                // send the message to the client
                farjs_messages.msgToServer('eval', msg);
                // save last code into the text buffer.
                textBuffer.setText(msg);
            }


            /**
             * Seting up the Nav Tabs
             */
			var navTabs;
			$(document).ready(function() {

				$('#fly_box').css('display', 'none');
				$('#big_box').css('display', 'none');

				navTabs = new VCNavTabs();
				navTabs.init({targetElement: $('.VCNavTabs') ,
							  onTabClick: function(i) {
								  switch(i) {
								  	case 0:
								  		hideAllTabs();
								  		$('#js_console').css('display', 'block');
									 break;
								  	case 1:
								  		hideAllTabs();
								  		$('#dom_inspector').css('display', 'block');
								  	 break;
								  	case 2:
								  		hideAllTabs();
								  		$('#events_inspector').css('display', 'block');
								  	 break;
								  	case 3:
								  		hideAllTabs();
								  		$('#sourceCode_inspector').css('display', 'block');
								  		$('#sourceCode_inspector_field').css('display', 'block');
								  		drawDomTree.requestGeneratedSourceCode();
								  	 break;
								  	case 4:
								  		hideAllTabs();
								  		$('#about_pannel').css('display', 'block');
								  	 break;

								  }
							  }
					});

				$('#message_input').keypress(function (event) {
					//alert(event.which);
				});


				// show the JS console
				$('#js_console').css('display', 'block');

			});

			/**
			 * Attach events after document is redy
			 */
			$(document).ready(function() {

				// Console text box
				$("#message_input").keydown(function (event) {

					//console.log(event)
					if(!event.altKey)
						return;


					switch(event.keyCode) {
						case 13:
							// SHIFT + ENTER , send MSG
							sendMessage(null);
							break;
						case 38:
							// UP Arrow, show last commands.
							var val = textBuffer.getPreviousText();
							$("#message_input").val(val);
							break;
						case 40:
							// DOWN Arrow, show next commands.
							var val = textBuffer.getNextText();
							$("#message_input").val(val);
							break;
					}


				});

				// if there is query string parameter tab go to this tab
				var t = getUrlVars();
				if(t == 'tab') {
			  		hideAllTabs();
			  		$('#about_pannel').css('display', 'block');
			  		navTabs.setActiveTab(4);
				}

			});


			function hideAllTabs() {
				$('#js_console').css('display', 'none');
				$('#dom_inspector').css('display', 'none');
				$('#events_inspector').css('display', 'none');
				$('#sourceCode_inspector').css('display', 'none');
				$('#sourceCode_inspector_field').css('display', 'none');
				$('#about_pannel').css('display', 'none');
			}

			function clearConsole() {
				$('#msglog').html('');
			}

			function clearConsoleInputBox() {
				$('#message_input').val('');
			}

			/**
			 * Add CSS property
			 */
			function addCSSProperty() {
				var htmlText = '' +
					'<div class="flybox_area">' +
					'property name : <input type="text" id="flybox_prop"><br/>' +
					'property value: <input type="text" id="flybox_val">' +
					'</div>' +
					'<p><a class="btn" onclick="requestAddCSSProperty()">OK</a>' +
					'<a class="btn" onclick="toggleBox(\'small\',\'false\')">Cancel</a></p>';
				$('#fly_box').html(htmlText);
				toggleBox('small', true);
			}

			/**
			 *
			 */
			function requestAddCSSProperty() {
				var prop = $('#fly_box  #flybox_prop').val();
				var val = $('#fly_box  #flybox_val').val();
				drawDomTree.requestUpdateStyle(prop, val);
				toggleBox('small', false);
			}


			/**
			 * Fly/Big Box
			 */
			function toggleBox(box, mode) {
				var _box = $('#fly_box');
				var _boxName = 'fly';
				if(box == 'big') {
					_box = $('#big_box');
					_boxName = 'big';
				}

				if(mode == true) {
					_box.css('display', 'block');
					window.setTimeout(function() {
						_box.attr('class', 'boxes ' + _boxName + '_box-zoomed');
						_box.addClass(_boxName + '_box-zoomed');
					}, 20);
				}
				else {
					_box.attr('class', 'boxes ' + _boxName + '_box');
					window.setTimeout(function() {
						_box.css('display', 'none');
					}, 300);
				}
			}


			/**
			 * Gets the outerHTML of the selected tag,
			 * shows the edit tag box and fill it with the selected tag's HTML contents
			 */
			function editTag() {
				var obj = $('#big_box');

				var textHTML = '' +
				'<div id="big_box_txt_area" class="big_box_txt_area" contentEditable="true">Loading ...</div>' +
				'<div class="big_box_buttons">' +
				'	<a class="btn" onclick="requestUpdateOuterTagHTML()">OK</a>' +
				'	<a class="btn" onclick="toggleBox(\'big\',\'false\')">Cancel</a>' +
				'</div>';
				'';

				obj.html(textHTML);
				toggleBox('big', true);
				// Get Tag's inner HTML text
				var i = parseInt(drawDomTree.selectedElementIndex);
				var htmlText = drawDomTree.returnTagInnerHTML(i);

				//htmlText = colorCode.indentText(htmlText);

				obj.find('.big_box_txt_area').html(htmlText);
				colorCode.init(obj.find('.big_box_txt_area'));
				//colorCode.indentText();
				colorCode.colorise();

				/*
				obj.find('.big_box_txt_area').keypress(function()
						{
							var htmlText = obj.find('.big_box_txt_area').html();
							htmlText = colorize_js.colorize(htmlText);
							obj.find('.big_box_txt_area').html(htmlText);
						});
				*/
			}

			function passPrase() {
				//$('#msglog').html( $('#message_input').html() + ':passphrase ');
				var val = $("#message_input").val();
				val += ":passphrase ";
				$("#message_input").val(val);
			}

			/**
			 *
			 */
			function requestUpdateOuterTagHTML() {
				var tagIndex = parseInt(drawDomTree.selectedElementIndex);
				var newOuterTagHTML = $('#big_box').find('.big_box_txt_area').text();
				newOuterTagHTML = newOuterTagHTML.split('    ').join('');
				//newOuterTagHTML = $('#big_box').find('.big_box_txt_area')[0].textContent;
				//alert(newOuterTagHTML);
				drawDomTree.requestUpdateOuterTagHTML(tagIndex, newOuterTagHTML);


				drawDomTree.requestRedrawSubDomTree(tagIndex);
				toggleBox('big', false);
			}


			function getUrlVars()
			{
			    var vars = [], hash;
			    //alert(window.location.href);
			    var hashes = window.location.href.slice(window.location.href.indexOf('?') + 1).split('&');
			    for(var i = 0; i < hashes.length; i++)
			    {
			        hash = hashes[i].split('=');
			        vars.push(hash[0]);
			        vars[hash[0]] = hash[1];
			    }
			    return vars;
			}