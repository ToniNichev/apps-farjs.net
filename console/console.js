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
			var socketOfflineMode = false;
			var eventsStreamEnabled = false;
			var eventsPaused = false;
			var eventsTargetOnly = false;
			var eventsKnownTypes = ['click','dblclick','mouseover','mouseout','focus','blur','input','change','submit','keydown','keyup'];
			var eventsTypeEnabled = {};
			var eventsItemsBuffer = [];
			var eventsBufferMax = 300;
			var prettyConsoleLogs = true;
			for(var et = 0; et < eventsKnownTypes.length; et++) {
				eventsTypeEnabled[eventsKnownTypes[et]] = true;
			}

			var docsZoom = 1.1;
			var docsZoomStep = 0.1;
			var docsZoomMin = 0.9;
			var docsZoomMax = 1.8;

			function clamp(value, min, max) {
				return Math.min(max, Math.max(min, value));
			}

			function setDocsZoom(value, persist) {
				var parsed = parseFloat(value);
				if(isNaN(parsed)) {
					parsed = 1.1;
				}
				docsZoom = clamp(Math.round(parsed * 100) / 100, docsZoomMin, docsZoomMax);
				$('#about_pannel').css('zoom', docsZoom);
				$('#docs_zoom_value').text(Math.round(docsZoom * 100) + '%');

				if(persist) {
					try {
						window.localStorage.setItem('farjs_docs_zoom', String(docsZoom));
					} catch(e) {}
				}
			}

			function initDocsZoomControls() {
				var stored = null;
				try {
					stored = window.localStorage.getItem('farjs_docs_zoom');
				} catch(e) {}

				if(stored) {
					setDocsZoom(stored, false);
				}
				else {
					setDocsZoom(1.1, false);
				}

				$('#docs_zoom_in').on('click', function() {
					setDocsZoom(docsZoom + docsZoomStep, true);
				});

				$('#docs_zoom_out').on('click', function() {
					setDocsZoom(docsZoom - docsZoomStep, true);
				});

				$('#docs_zoom_reset').on('click', function() {
					setDocsZoom(1.1, true);
				});
			}

			function setPrettyConsoleLogs(enabled, persist) {
				prettyConsoleLogs = !!enabled;
				if(typeof drawDomTree.setPrettyConsoleLogs === 'function') {
					drawDomTree.setPrettyConsoleLogs(prettyConsoleLogs);
				}
				$('#console_pretty_toggle')
					.toggleClass('is-active', prettyConsoleLogs)
					.text(prettyConsoleLogs ? 'Pretty JSON: On' : 'Pretty JSON: Off');

				if(persist) {
					try {
						window.localStorage.setItem('farjs_pretty_console_logs', prettyConsoleLogs ? '1' : '0');
					} catch(e) {}
				}
			}

			function initPrettyConsoleToggle() {
				var stored = null;
				try {
					stored = window.localStorage.getItem('farjs_pretty_console_logs');
				} catch(e) {}
				if(stored === '0') {
					setPrettyConsoleLogs(false, false);
				}
				else {
					setPrettyConsoleLogs(true, false);
				}

				$('#console_pretty_toggle').on('click', function(event) {
					event.preventDefault();
					setPrettyConsoleLogs(!prettyConsoleLogs, true);
				});
			}

			function isRestrictedWhenOffline(tabIndex) {
				return tabIndex === 1 || tabIndex === 2 || tabIndex === 3;
			}

			function updateSocketNotice(text, isWarning) {
				var notice = $('#socket_notice');
				if(!notice.length) return;
				notice.text(text);
				notice.toggleClass('is-warning', !!isWarning);
				notice.toggleClass('is-hidden', !text);
			}

			function applyOfflineTabState() {
				if(!navTabs || !navTabs.targetElement) return;
				navTabs.targetElement.find('li').each(function(i) {
					var restricted = isRestrictedWhenOffline(i);
					navTabs.setTabDisabled(i, socketOfflineMode && restricted);
					if(socketOfflineMode && restricted) {
						$(this).attr('title', 'Unavailable while socket server is offline');
					}
					else {
						$(this).removeAttr('title');
					}
				});
			}

			function setSocketOfflineMode(isOffline) {
				socketOfflineMode = !!isOffline;
				$('body').toggleClass('socket-offline', socketOfflineMode);
				applyOfflineTabState();
				if(socketOfflineMode) {
					updateSocketNotice('Socket server is offline. Only JS Console and About are available until connection is restored.', true);
					if(navTabs && isRestrictedWhenOffline(navTabs._prevTabIndex)) {
						navTabs.setActiveTab(0);
						hideAllTabs();
						$('#js_console').css('display', 'block');
					}
				}
				else {
					updateSocketNotice('');
				}
			}

			function getSelectedDomIndex() {
				var idx = parseInt(drawDomTree.selectedElementIndex, 10);
				return isNaN(idx) ? null : idx;
			}

			function setDomEditHint(text, isWarning) {
				var hint = $('#dom_edit_hint');
				if(!hint.length) return;
				hint.text(text);
				hint.toggleClass('is-warning', !!isWarning);
			}

			function setDomEditActionsEnabled(enabled, selectedLabel) {
				var canEdit = !!enabled;
				$('#btn_edit_selected_tag, #btn_add_css_property')
					.toggleClass('is-disabled', !canEdit)
					.attr('aria-disabled', !canEdit);

				if(canEdit) {
					var label = selectedLabel || 'element';
					setDomEditHint('Selected ' + label + '. Use Edit HTML to update markup or + CSS to add a style.', false);
				}
				else {
					setDomEditHint('Select an element in the DOM tree to unlock HTML and CSS editing.', false);
				}
			}

			function setDomTreeStatus(loading, message, ready) {
				var status = $('#dom_tree_status');
				if(!status.length) return;
				if(loading) {
					status.text(message || 'Loading DOM tree...');
					status.removeClass('is-hidden is-ready');
					return;
				}
				if(ready) {
					status.text(message || 'DOM tree loaded.');
					status.removeClass('is-hidden').addClass('is-ready');
					window.setTimeout(function() {
						status.addClass('is-hidden').removeClass('is-ready');
					}, 2500);
					return;
				}
				status.addClass('is-hidden').removeClass('is-ready');
			}

			function escapeHtml(text) {
				return String(text)
					.replace(/&/g, '&amp;')
					.replace(/</g, '&lt;')
					.replace(/>/g, '&gt;')
					.replace(/"/g, '&quot;')
					.replace(/'/g, '&#39;');
			}

			function getEnabledEventTypes() {
				var types = [];
				for(var i = 0; i < eventsKnownTypes.length; i++) {
					var t = eventsKnownTypes[i];
					if(eventsTypeEnabled[t]) types.push(t);
				}
				return types;
			}

			function syncEventsStreamConfig() {
				if(typeof drawDomTree.requestEventsStream !== 'function') return;
				var selectedIndex = getSelectedDomIndex();
				drawDomTree.requestEventsStream({
					enabled: eventsStreamEnabled,
					targetOnly: eventsTargetOnly,
					targetIndex: selectedIndex,
					eventTypes: getEnabledEventTypes()
				});
			}

			function setEventsStreamEnabled(enabled) {
				eventsStreamEnabled = !!enabled;
				syncEventsStreamConfig();
				$('#events_toggle_btn').text(eventsStreamEnabled ? 'Stop' : 'Start');
			}

			function setEventsPaused(paused) {
				eventsPaused = !!paused;
				$('#events_pause_btn').text(eventsPaused ? 'Resume' : 'Pause');
			}

			function renderEventsStream() {
				var stream = $('#events_stream');
				if(!stream.length) return;
				var counter = $('#events_counter');
				var filter = ($('#events_filter').val() || '').toLowerCase().trim();
				if(eventsItemsBuffer.length === 0) {
					stream.html('<div class="events-empty">No events yet. Interact with the page on device.</div>');
					if(counter.length) counter.text('0 / 0');
					return;
				}

				var rows = [];
				var shown = 0;
				for(var i = eventsItemsBuffer.length - 1; i >= 0; i--) {
					var item = eventsItemsBuffer[i];
					if(!eventsTypeEnabled[item.type]) continue;
					var line = (item.type + ' ' + item.target + ' ' + item.value).toLowerCase();
					if(filter && line.indexOf(filter) < 0) continue;
					shown++;
					rows.push(
						'<div class="event-row">' +
						'<span class="event-time">' + escapeHtml(item.timeShort || '') + '</span>' +
						'<span class="event-type">' + escapeHtml(item.type || '') + '</span>' +
						'<span class="event-target">' + escapeHtml(item.target || '') + '</span>' +
						'<span class="event-value">' + escapeHtml(item.value || '') + '</span>' +
						'</div>'
					);
				}
				if(rows.length === 0) {
					stream.html('<div class="events-empty">No events match this filter.</div>');
					if(counter.length) counter.text('0 / ' + eventsItemsBuffer.length);
					return;
				}
				stream.html(rows.join(''));
				if(counter.length) counter.text(shown + ' / ' + eventsItemsBuffer.length);
			}

			function addEventItem(detail) {
				var dt = detail && detail.time ? new Date(detail.time) : new Date();
				var timeShort = dt.toTimeString().slice(0, 8);
				eventsItemsBuffer.push({
					timeShort: timeShort,
					type: (detail && detail.type) || '',
					target: (detail && detail.target) || '',
					value: (detail && detail.value) || ''
				});
				if(eventsItemsBuffer.length > eventsBufferMax) {
					eventsItemsBuffer = eventsItemsBuffer.slice(eventsItemsBuffer.length - eventsBufferMax);
				}
				if(!eventsPaused) {
					renderEventsStream();
				}
			}

			function exportEventsJson() {
				var json = JSON.stringify(eventsItemsBuffer, null, 2);
				var blob = new Blob([json], {type: 'application/json'});
				var url = URL.createObjectURL(blob);
				var a = document.createElement('a');
				a.href = url;
				a.download = 'farjs-events-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				URL.revokeObjectURL(url);
			}

			document.addEventListener('farjs-socket-status', function(e) {
				var connected = !!(e && e.detail && e.detail.connected);
				setSocketOfflineMode(!connected);
			});

			document.addEventListener('farjs-dom-selection-changed', function(e) {
				var detail = (e && e.detail) ? e.detail : {};
				var hasSelection = !(detail.index === null || typeof detail.index === 'undefined');
				setDomEditActionsEnabled(hasSelection, detail.label);
				if(eventsStreamEnabled && eventsTargetOnly) {
					syncEventsStreamConfig();
				}
			});

			document.addEventListener('farjs-dom-tree-loading', function(e) {
				var detail = (e && e.detail) ? e.detail : {};
				setDomTreeStatus(!!detail.loading, detail.message, !!detail.ready);
			});

			document.addEventListener('farjs-dom-event', function(e) {
				var detail = (e && e.detail) ? e.detail : {};
				addEventItem(detail);
			});

			$(document).ready(function() {

				$('#fly_box').css('display', 'none');
				$('#big_box').css('display', 'none');

				navTabs = new VCNavTabs();
				navTabs.init({targetElement: $('.VCNavTabs') ,
							  onTabClick: function(i) {
							  	  if(socketOfflineMode && isRestrictedWhenOffline(i)) {
							  	  	updateSocketNotice('Connect the socket server to unlock HTML Elements, Events, and Source Code.', true);
							  	  	navTabs.setActiveTab(0);
							  	  	hideAllTabs();
							  	  	$('#js_console').css('display', 'block');
							  	  	return;
							  	  }
								  switch(i) {
								  	case 0:
								  		setEventsStreamEnabled(false);
								  		hideAllTabs();
								  		$('#js_console').css('display', 'block');
									 break;
								  	case 1:
								  		setEventsStreamEnabled(false);
								  		hideAllTabs();
								  		$('#dom_inspector').css('display', 'block');
								  		setDomTreeStatus(true, 'Loading live DOM tree from connected device...', false);
								  		drawDomTree.requestRedrawDomTree();
								  	 break;
								  	case 2:
								  		hideAllTabs();
								  		$('#events_inspector').css('display', 'block');
								  		if(!eventsStreamEnabled) {
								  			setEventsStreamEnabled(true);
								  		}
								  		renderEventsStream();
								  	 break;
								  	case 3:
								  		setEventsStreamEnabled(false);
								  		hideAllTabs();
								  		$('#sourceCode_inspector').css('display', 'block');
								  		$('#sourceCode_inspector_field').css('display', 'block');
								  		drawDomTree.requestGeneratedSourceCode();
								  	 break;
								  	case 4:
								  		setEventsStreamEnabled(false);
								  		hideAllTabs();
								  		$('#about_pannel').css('display', 'block');
								  	 break;

								  }
							  }
					});

				setDomEditActionsEnabled(false);
				initDocsZoomControls();
				initPrettyConsoleToggle();
				$('#events_toggle_btn').on('click', function() {
					setEventsStreamEnabled(!eventsStreamEnabled);
				});
				$('#events_pause_btn').on('click', function() {
					setEventsPaused(!eventsPaused);
					if(!eventsPaused) renderEventsStream();
				});
				$('#events_clear_btn').on('click', function() {
					eventsItemsBuffer = [];
					renderEventsStream();
				});
				$('#events_export_btn').on('click', function() {
					exportEventsJson();
				});
				$('#events_filter').on('input', function() {
					renderEventsStream();
				});
				$('#events_target_only').on('change', function() {
					eventsTargetOnly = $(this).is(':checked');
					if(eventsStreamEnabled) syncEventsStreamConfig();
				});
				$('.events-type-toggle').on('change', function() {
					var type = $(this).attr('data-type');
					eventsTypeEnabled[type] = $(this).is(':checked');
					if(eventsStreamEnabled) syncEventsStreamConfig();
					renderEventsStream();
				});
				setEventsPaused(false);
				renderEventsStream();

				setSocketOfflineMode(typeof _farjs_server_down !== 'undefined' && _farjs_server_down === true);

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
				if(getSelectedDomIndex() === null) {
					setDomEditHint('Select an element first, then add a CSS property.', true);
					return;
				}
				var newPropField = $('#DrawDomTree_styles .row_property_new .css_name_new').first();
				if(!newPropField.length) {
					// Ensure styles are loaded, then try again.
					drawDomTree.requestGetCSS(getSelectedDomIndex());
					window.setTimeout(function() { addCSSProperty(); }, 180);
					return;
				}
				var section = newPropField.closest('.styles-section');
				if(section.length && section[0].scrollIntoView) {
					section[0].scrollIntoView({ block: 'nearest' });
				}
				newPropField.focus();
				if(typeof drawDomTree.selectElementContents === 'function') {
					drawDomTree.selectElementContents(newPropField[0]);
				}
				setDomEditHint('Add CSS inline: type property, press Enter, type value, press Enter to apply.', false);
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
				if(getSelectedDomIndex() === null) {
					setDomEditHint('Select an element first, then click Edit HTML.', true);
					return;
				}
				var obj = $('#big_box');
				var textHTML = '' +
				'<div class="html-editor">' +
				'  <div class="html-editor__header">' +
				'    <strong>Edit HTML</strong>' +
				'    <span>Tip: <kbd>Ctrl/Cmd</kbd>+<kbd>Enter</kbd> to apply, <kbd>Esc</kbd> to cancel</span>' +
				'  </div>' +
				'  <textarea id="big_box_html_editor" class="html-editor__textarea" spellcheck="false"></textarea>' +
				'  <div class="html-editor__footer">' +
				'    <a class="btn btn-primary" onclick="requestUpdateOuterTagHTML()">Apply Changes</a>' +
				'    <a class="btn" onclick="toggleBox(\'big\',\'false\')">Cancel</a>' +
				'  </div>' +
				'</div>';

				obj.html(textHTML);
				toggleBox('big', true);
				// Get Tag's inner HTML text
				var i = getSelectedDomIndex();
				var encodedHtmlText = drawDomTree.returnTagInnerHTML(i);
				var htmlText = $('<textarea/>').html(encodedHtmlText).text();
				var editor = obj.find('#big_box_html_editor');
				editor.val(htmlText);
				editor.focus();
				editor[0].setSelectionRange(0, 0);
				editor.on('keydown', function(event) {
					if((event.ctrlKey || event.metaKey) && event.keyCode === 13) {
						event.preventDefault();
						requestUpdateOuterTagHTML();
						return;
					}
					if(event.keyCode === 27) {
						event.preventDefault();
						toggleBox('big', false);
					}
				});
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
				var tagIndex = getSelectedDomIndex();
				if(tagIndex === null) {
					setDomEditHint('No element selected. Pick an element in the DOM tree first.', true);
					return;
				}
				var newOuterTagHTML = $('#big_box').find('#big_box_html_editor').val();
				if(typeof newOuterTagHTML !== 'string' || !newOuterTagHTML.trim()) {
					setDomEditHint('HTML cannot be empty. Edit markup and try again.', true);
					return;
				}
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