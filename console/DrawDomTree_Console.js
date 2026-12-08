/**
 * DrawDomTree_Console 1.0
 *
 * requires:
 * 	divs: #DrawDomTree_Wrapper, #DrawDomTree_body, #DrawDomTree_styles
 */

function DrawDomTree_Console() {
	this._count = 0;
	this._traverseFoundTag = null;
	this.remoteConnectionInstance = null;
	this.selectedElementIndex = null;

	this.onMessageSentToServer = null;
	this.onMessageFromServer = null;

	this._lastSelectedConsoleTitle = null;
	this.prettyConsoleLogs = true;

	this._DOMTreeObject= null;
	this._DOMTreeObjectExpandedStatus = {};

	this.tmp = null;


	this.init = function(_remoteConnectionInstance, _onMessageFromServer, _onMessageSentToServer) {
		var self = this;
		var message = '';
		this.remoteConnectionInstance = _remoteConnectionInstance;
		this.onMessageFromServer = _onMessageFromServer;
		this.onMessageSentToServer = _onMessageSentToServer;

		this.remoteConnectionInstance.init(
				/**
				 * On message received from the server
				 */
				function(from, to, type, message) {

					var class_id = '';
					switch(type) {
						case 'server_send_sosket_id':
							// ##########################################
							// connection established, socket ID received
							// ##########################################
							//message = 'FarJS: Established connection to the server with id: ' + message;
							message = self.formatConsoleMessage('Established connection to the server with id: ' + message);
							document.dispatchEvent(new CustomEvent('farjs-socket-status', { detail: { connected: true } }));
							break;
					case 'message_to_console':
						// ##########################################
						// message sent from client to the console
						// ##########################################
						self.remoteConnectionInstance.sysCommand(message);
						message = self.formatConsoleMessage(message);
						break;

					case 'pairing_error':
						// ##########################################
						// pairing failed - passphrase not found
						// ##########################################
						message = self.formatConsoleMessage('Pairing failed: ' + message);
						break;

						case 'dom_sending_generated_source_code':
							// ##########################################
							// show generated source content
							// ##########################################
							message = message.split('<').join('&lt;');
							message = message.split('>').join('&gt;');


							$('#sourceCode_inspector_field').html(message);
							var colorCode = new MotleyColorize();
							colorCode.init($('#sourceCode_inspector_field'));
							colorCode.colorise();
							message = '';

							//message = message.split('<').join('&lt;');
							//message = message.split('>').join('&gt;');
							break;


						case 'handshake_confirmed':
							// ##########################################
							// consolle connected with the client
							// ##########################################
							message = self.formatConsoleMessage('Handshake successfull with client id :' + from);
							self.requestRedrawDomTree();
							break;

						case 'console_log':
							// ##########################################
							// receive console mesage from the client
							// ##########################################
							message = self.formatConsoleLogMessage(message);
							break;
						case 'runtime_jserror':
							// receive runtime error from the client
							message = 'Runtime JS Error: ' + message;
							break;
						case 'dom_sending_dom_tree_object':
							// ##########################################
							// refresh the DOM tree
							// ##########################################
							self._DOMTreeObject = message;
							var resultHTML = self.traverseDOMTreeObject(message, 'return_console_tree', 0)[0];
							$('#DrawDomTree_body').html(resultHTML);
							drawDomTree.redrawDomTree();
							// Mark current element as selected, or select first node if none is selected yet.
							var i = parseInt(self.selectedElementIndex, 10);
							var selectedTitle = null;
							if(!isNaN(i)) {
								selectedTitle = $("#" + i + "_tag_wrapper .tag_wrapper_title").first()[0];
							}
							if(selectedTitle) {
								$(selectedTitle).trigger('click');
							}
							else {
								var firstTitle = $("#DrawDomTree_Wrapper #DrawDomTree_body .tag_wrapper_title").first()[0];
								if(firstTitle) {
									$(firstTitle).trigger('click');
								}
							}
							document.dispatchEvent(new CustomEvent('farjs-dom-tree-loading', {
								detail: { loading: false, ready: true, message: 'DOM tree loaded.' }
							}));
							message = '';
							break;
						case 'dom_sending_sub_dom_tree_object':
							// ##########################################
							// refresh a portion of the DOM tree
							// ##########################################
			    		var Obj;
			    		try { Obj = JSON.parse(message); } catch(e) { console.error('Invalid JSON in sub_dom_tree:', e); break; }
			    		var elementIndex = Obj.element_index;
			    		var sub_dom_obj = Obj.sub_dom_obj;
							drawDomTree.setObjectAtIndex(elementIndex, sub_dom_obj);
							// re-draw the console tree
							var resultHTML = drawDomTree.traverseDOMTreeObject(drawDomTree._DOMTreeObject, 'return_console_tree', 0)[0];
							$('#DrawDomTree_body').html(resultHTML);
							drawDomTree.redrawDomTree();
							// Mark current element as selected
							//$("#" + self.selectedElementIndex + "_tag_wrapper .tag_wrapper_title")[0].trigger('click');
							//$("#" + self.selectedElementIndex + "_tag_wrapper .tag_wrapper_title")[0].trigger('click');

							//var o = $("#DrawDomTree_Wrapper #DrawDomTree_body .tag_wrapper_title");
							//$(o[self.selectedElementIndex]).trigger('click');
							//$(o[self.selectedElementIndex]).trigger('click');

							document.dispatchEvent(new CustomEvent('farjs-dom-tree-loading', {
								detail: { loading: false, ready: true, message: 'DOM tree updated.' }
							}));
							message='';
							break;
						case 'dom_get_css':
							// ##########################################
							//	Sending CSS
							// ##########################################
							drawDomTree._responceCSS(message);
							message = '';
							break;
						case 'dom_event_stream_item':
							try {
								var eventPayload = typeof message === 'string' ? JSON.parse(message) : message;
								document.dispatchEvent(new CustomEvent('farjs-dom-event', {
									detail: eventPayload || {}
								}));
							} catch(e) {
								console.error('Invalid dom event payload:', e);
							}
							message = '';
							break;
					case 'dom_sending_sub_tree_object':
						// ##########################################
						// Sending Sub-Tree object
						// ##########################################
						self.tmp = message;
							break;
					}

					if(message) {
						class_id = 'msg_' + type;
						message = '<span class="' + class_id + '">' + message + '</span>';

						self.messageConsole_AddMessage(message);

						// pass to the callback function if defined
						if(self.onMessageFromServer != null)
							self.onMessageFromServer(from, to, type, message);
					}
				},
				/**
				 * On message sent to the server
				 */
				function(msg) {
					// pass to the callback function if defined
					if(self.onMessageSentToServer != null)
						self.onMessageSentToServer(msg);
				} );

		this.remoteConnectionInstance.connect();
	}

	/**
	 * Request Generated Source Code text
	 */
	this.requestGeneratedSourceCode = function() {
		this.remoteConnectionInstance.msgToServer('dom_request_send_generated_source_code', '');
	}

	this.requestEventsStream = function(configOrEnabled) {
		var payload = {};
		if(typeof configOrEnabled === 'object' && configOrEnabled !== null) {
			payload = configOrEnabled;
		}
		else {
			payload = {enabled: !!configOrEnabled};
		}
		var msg = JSON.stringify(payload);
		this.remoteConnectionInstance.msgToServer('dom_events_stream_control', msg);
	}

	/**
	 * Request a fresh DOM tree object
	 */
	this.requestRedrawDomTree = function() {
		document.dispatchEvent(new CustomEvent('farjs-dom-tree-loading', {
			detail: { loading: true, message: 'Loading live DOM tree from connected device...' }
		}));
		this.remoteConnectionInstance.msgToServer('dom_request_send_dom_tree_object', '');
	}


	/**
	 * Request a fresh portion of the DOM tree object. A sub-object
	 */
	this.requestRedrawSubDomTree = function(tagIndex) {
		var msg = {element_index : tagIndex};
		var msgText = JSON.stringify(msg);
		this.remoteConnectionInstance.msgToServer('dom_request_send_sub_dom_tree_object', msgText);
	}







	/**
	 * Gets sub object from 'this._DOMTreeObject'
	 * @param int selIndex
	 */

	this.getObjectAtIndex = function(selIndex) {
	    var result = this._getSetObjectAtIndex(this._DOMTreeObject, selIndex, null);
	    return result[0];
	}

	/**
	 *
	 */
	this.setObjectAtIndex = function(selIndex, subObj) {
	    var result = this._getSetObjectAtIndex(this._DOMTreeObject, selIndex, subObj);
	    return result[0];
	}

	/**
	 * returns or sets sub object
	 * If 'SetObject' is null, this function will just return the object at
	 * selected index, or will set the object at selected index if 'SetObject' is not null
	 *
	 */
	this._getSetObjectAtIndex = function (obj, selIndex, SetObject) {
	    var result = [null, true];
	    if(obj == null)
	        return result;
	    for(var tagIndex in obj) {
	        var tag_index = tagIndex;
	        var tag_inner_tag = obj[tagIndex]['inner_tags'];
	        // when selected index is reached, return the object, and set
	        // the second parameter to false to stop the recursion.
	        if(selIndex == tagIndex) {
	        	if(SetObject != null) {
	        		// Sets the sub object to the SetObject parameter
					obj[tagIndex] = SetObject;
				}
	            return [obj[tagIndex], false];
	        }
	        result = this._getSetObjectAtIndex(tag_inner_tag, selIndex, SetObject);
	        // if second return param is false, stop recursion
	        if(result[1] == false) {
	            return result;
	        }
	    }
	    return result;
	}

	/**
	 * Gets tag's inner HTML text
	 */
	this.returnTagInnerHTML = function(tagIndex) {
		this._count = 0;
		this.foundTag = null;
		var result = this.traverseDOMTreeObject(this._DOMTreeObject, 'return_tag_inner_html', tagIndex)[0];
		// transform result to HTML Object, escape the HTML characters and prints it out.
		result = this.escapeHTML(result);
		return result;
	}

    /**
     * Traverses the DOMTreeObject
     *
     *	@param obj
     *	@param mode
     *	@param index
     *
     * retrn []
     */
	this.traverseDOMTreeObject = function(obj, mode, index) {
		index = parseInt(index);
	    if(obj == null)
		       return '';
		    var resultHTML = '';
		    for(var tagIndex in obj) {
		        var tag_index = tagIndex;
		        var tag_name = obj[tagIndex]['tag_name'].toLowerCase();
		        var tag_text_content = obj[tagIndex]['text_content'];
		        var tag_attr = obj[tagIndex]['tag_attr'];
		        var tag_inner_tag = obj[tagIndex]['inner_tags'];

		        // if this is not 'real' tag, but textNode or comment,
		        // print out the text and skip the other steps that are needed only for tags
		        if(tag_name == '#text') {
		        	if(index == 0 ||  tag_index >= index) {
		        		// pass the text only if the whole DOM tree is requested,
		        		// or if the selected tag index > than the current tag index
		        		resultHTML += tag_text_content;
		        	}
		        	continue;
		        }

		        // sets up or reads the expanded attribute
		        if(typeof this._DOMTreeObjectExpandedStatus[tagIndex] == 'undefined')
			        this._DOMTreeObjectExpandedStatus[tagIndex] = {expanded:false, name:''};
		        var tag_expanded = this._DOMTreeObjectExpandedStatus[tagIndex].expanded;

		        // gets tag attributes
		        var tmp = '';
		        for(var attr in tag_attr) {
		        	tmp += ' ' + attr + '="' + tag_attr[attr] + '"';
		        }
		        tag_attr = tmp;

		        switch(mode) {
		           case'return_console_tree':
		        	   	var tag_has_children = (tag_inner_tag != null && Object.keys(tag_inner_tag).length > 0);
		        	   	// opening tag
	        	        resultHTML += this.drawConsoleTagStart(tag_index, tag_name, tag_attr, tag_expanded, tag_has_children);
	        	        // step into the tag and get the HTML portion ( [0] )
	        	        resultHTML += this.traverseDOMTreeObject(tag_inner_tag, mode, index)[0];
	        	        // closing tag
	        	        resultHTML += this.drawConsoleTagEnd(tag_index, tag_name);
	        	        break;

		           case'return_console_inner_tag':
		        	   	// opening tag
		        	   	if(tag_index >= index)
		        	   		resultHTML += this.drawConsoleTagStart(tag_index, tag_name, tag_attr, false);
	        	        // step into the tag and get the HTML portion ( [0] )
	        	        var res = this.traverseDOMTreeObject(tag_inner_tag, mode, index)[0];
	        	        resultHTML += res[0];
	        	        // closing tag
	        	        if(tag_index >= index)  {
	        	        	resultHTML += this.drawConsoleTagEnd(tag_index, tag_name);
	        	        }
	        	        if(tag_index == index || res[1] == true) {
	        	        	return [resultHTML, true];
	        	        }
	        	        break;

	        	   case'return_tag_inner_html':


	        	       if(tag_index >= index) {

	            	       resultHTML += '<' + tag_name + tag_attr + '>';
	            	       //+ tag_text_content;
	        	    	   //resultHTML += '!';
	        	       }

	        	       // step into the tag
	            	   var res = this.traverseDOMTreeObject(tag_inner_tag, mode, index);
	            	   resultHTML += res[0];

	        	       if(tag_index >= index)  {
	            	       resultHTML += '</' + tag_name + '>';
	        	       }

	            	   if(tag_index == index || res[1] == true) {
	                    //console.log(">>>>>>>>>>>>>>" + tag_index);

	            	       return [resultHTML, true];
	            	   }
	        	       break;
	    	    }
		    }
		    // scecond parameter is terminating the traversing
			return [resultHTML, false];
	}










	this.drawConsoleTagStart = function(index, tagName, tagAttributes, tag_expanded, tag_has_children) {
	    var result = '';
		result =  '<div id="' + index + '_tag_wrapper" class="tag_wrapper">\n';
		// title
		//var selected_class = this.selectedElementIndex == index ? ' selected_tag_title' : '';
		var has_children = tag_has_children ? '1' : '0';
		var expanded = tag_expanded ? 'true' : 'false';
		var leaf_class = tag_has_children ? '' : ' is-leaf';
		result += '	<div class="tag_wrapper_title' + leaf_class + '" data-ddt_count="' + index + '" data-has-children="' + has_children + '" tabindex="0" role="treeitem" aria-expanded="' + expanded + '" title="Click to expand/collapse. Double-click to edit HTML.">\n';
		result += '    <span class="tree-branch" aria-hidden="true"></span>';
		result += '    <span class="tag-angle">&lt;</span>';
		result += '    <span class="tag-name">' + this.escapeHTML(tagName) + '</span>';
		if(tagAttributes && tagAttributes.trim() !== '') {
			result += '    <span class="tag-attrs">' + this.escapeHTML(tagAttributes) + '</span>';
		}
		result += '    <span class="tag-angle">&gt;</span>';
		result += '</div>';
		// body
		var expanded_class = tag_expanded ? ' tag_expand' : '';
		result += '	<div class="tag_wrapper_body' + expanded_class + '">';
		//result += tagInnerText;
		return result;
	}

	this.drawConsoleTagEnd = function(tag_index, tag_name) {
		var result = '';
		if(tag_name == 'input' || tag_name == 'br' || tag_name == 'hr') {
			// these are empty tags!
			// @todo: find a better way to distinguish if this is an empty tag
		}
		else {
			// adding empty div to ensure new line.
			result += "<div></div><span class='closing_tags'><span class='tag-angle'>&lt;/</span><span class='tag-name'>" + this.escapeHTML(tag_name) + "</span><span class='tag-angle'>&gt;</span></span>";
		}
		result += '</div>\n';
		result += '</div>\n';
		return result;
	}












	/**
	 * Expand or collapse selected tag
	 */

	this.toggleTagTest = function(tagObj) {
		var target = $(tagObj).parent().find('.tag_wrapper_body');
		target = $(target[0]); // comment this if you want to expand all sub-tags

			//
			// Expand selected tag
			//
			// Add selected class to the clicked tag title
			if(this._lastSelectedConsoleTitle!=null)
				this._lastSelectedConsoleTitle.removeClass('selected_tag_title');
			$(tagObj).addClass('selected_tag_title');
			this._lastSelectedConsoleTitle = $(tagObj);
			// Div clicked, and is expanding
			target.addClass("tag_expand");
			var elementIndex = this.getSelectedElementIndex($(tagObj));
			this.selectedElementIndex = elementIndex;
			// print the css styles
			this.toggleSelected($(tagObj), false);
			this.requestGetCSS(elementIndex);
			this.toggleSelected($(tagObj), true);
			// sets expanded/collapsed
			var subObj = this.getObjectAtIndex(elementIndex);
			//subObj.expanded = true;
			if(typeof(this._DOMTreeObjectExpandedStatus[elementIndex]) == 'undefined')
				this._DOMTreeObjectExpandedStatus[elementIndex] = {expanded: false, name:''};
			this._DOMTreeObjectExpandedStatus[elementIndex].expanded = true;
			return false;

	}





	this.toggleTag = function(tagObj) {
		if(!this._hasExpandableChildren(tagObj)) {
			this.selectTag(tagObj);
			return false;
		}

		var target = $(tagObj).parent().find('.tag_wrapper_body');
		target = $(target[0]); // comment this if you want to expand all sub-tags
		if(target.hasClass("tag_expand") ) {
			//
			// Colapse expanded tag
			//
			target.removeClass("tag_expand");
			$(tagObj).removeClass('selected_tag');
			var elementIndex = this.getSelectedElementIndex($(tagObj));
			// sets expanded/collapsed
			var subObj = this.getObjectAtIndex(elementIndex);
			if(typeof(this._DOMTreeObjectExpandedStatus[elementIndex]) == 'undefined')
				this._DOMTreeObjectExpandedStatus[elementIndex] = {expanded: false, name:''};
			this._DOMTreeObjectExpandedStatus[elementIndex].expanded = false;
			$(tagObj).attr('aria-expanded', 'false');
		}
		else {
			//
			// Expand selected tag
			//
			// Add selected class to the clicked tag title
			if(this._lastSelectedConsoleTitle!=null)
				this._lastSelectedConsoleTitle.removeClass('selected_tag_title');
			$(tagObj).addClass('selected_tag_title');
			this._lastSelectedConsoleTitle = $(tagObj);
			// Div clicked, and is expanding
			target.addClass("tag_expand");
			var elementIndex = this.getSelectedElementIndex($(tagObj));
			this.selectedElementIndex = elementIndex;
			// print the css styles
			this.toggleSelected($(tagObj), false);
			this.requestGetCSS(elementIndex);
			this.toggleSelected($(tagObj), true);
			// sets expanded/collapsed
			var subObj = this.getObjectAtIndex(elementIndex);
			//subObj.expanded = true;
			if(typeof(this._DOMTreeObjectExpandedStatus[elementIndex]) == 'undefined')
				this._DOMTreeObjectExpandedStatus[elementIndex] = {expanded: false, name:''};
			this._DOMTreeObjectExpandedStatus[elementIndex].expanded = true;
			$(tagObj).attr('aria-expanded', 'true');
			return false;
		}
	}

	/**
	 *
	 */
	this.selectTag = function(tagObj) {
		var target = $(tagObj).parent().find('.tag_wrapper_body');
		target = $(target[0]); // comment this if you want to expand all sub-tags

		// Add selected class to the clicked tag title
		if(this._lastSelectedConsoleTitle!=null)
			this._lastSelectedConsoleTitle.removeClass('selected_tag_title');
		$(tagObj).addClass('selected_tag_title');
		this._lastSelectedConsoleTitle = $(tagObj);
		// Div clicked, and is expanding
		//target.addClass("tag_expand");
		var elementIndex = this.getSelectedElementIndex($(tagObj));
		this.selectedElementIndex = elementIndex;
		if(typeof(tagObj.focus) === 'function') {
			tagObj.focus();
		}
		this.scrollTagIntoView(tagObj);
		// print the css styles
		this.toggleSelected($(tagObj), false);
		this.requestGetCSS(elementIndex);
		this.toggleSelected($(tagObj), true);
		this._emitSelectionChange(tagObj, elementIndex);
		// sets expanded/collapsed
		//var subObj = this.getObjectAtIndex(elementIndex);
		//subObj.expanded = true;
		//if(typeof(this._DOMTreeObjectExpandedStatus[elementIndex]) == 'undefined')
		//	this._DOMTreeObjectExpandedStatus[elementIndex] = {expanded: false, name:''};
		//this._DOMTreeObjectExpandedStatus[elementIndex].expanded = true;
	}

	this._emitSelectionChange = function(tagObj, elementIndex) {
		var label = '';
		if(tagObj) {
			label = $(tagObj).text();
			if(label) {
				label = label.replace(/\s+/g, ' ').trim();
			}
		}
		document.dispatchEvent(new CustomEvent('farjs-dom-selection-changed', {
			detail: {
				index: elementIndex,
				label: label
			}
		}));
	}

	this.scrollTagIntoView = function(tagObj) {
		if(tagObj && typeof tagObj.scrollIntoView === 'function') {
			tagObj.scrollIntoView({block: 'nearest'});
		}
	}

	this._hasExpandableChildren = function(tagObj) {
		var body = $(tagObj).siblings('.tag_wrapper_body').first();
		if(!body.length) return false;
		return body.children('.tag_wrapper').length > 0;
	}

	this._getVisibleTitles = function() {
		return $("#DrawDomTree_Wrapper #DrawDomTree_body .tag_wrapper_title:visible");
	}

	this._getTitleAtOffset = function(currentTagObj, offset) {
		var titles = this._getVisibleTitles();
		if(!titles.length) return null;

		var currentIndex = titles.index(currentTagObj);
		if(currentIndex < 0) return titles[0];

		var nextIndex = currentIndex + offset;
		if(nextIndex < 0) nextIndex = 0;
		if(nextIndex >= titles.length) nextIndex = titles.length - 1;
		return titles[nextIndex];
	}

	this._getFirstVisibleTitle = function() {
		var titles = this._getVisibleTitles();
		return titles.length ? titles[0] : null;
	}

	this._getLastVisibleTitle = function() {
		var titles = this._getVisibleTitles();
		return titles.length ? titles[titles.length - 1] : null;
	}

	this._getParentTitle = function(tagObj) {
		return $(tagObj)
			.closest('.tag_wrapper')
			.parent()
			.closest('.tag_wrapper')
			.children('.tag_wrapper_title')
			.first()[0] || null;
	}

	this._getFirstChildTitle = function(tagObj) {
		return $(tagObj)
			.siblings('.tag_wrapper_body')
			.children('.tag_wrapper')
			.children('.tag_wrapper_title')
			.first()[0] || null;
	}

	this.handleTreeKeyboardNavigation = function(event, tagObj) {
		var key = event.which || event.keyCode;
		var targetTag = null;
		var hasChildren = this._hasExpandableChildren(tagObj);
		var isExpanded = $(tagObj).siblings('.tag_wrapper_body').first().hasClass('tag_expand');

		switch(key) {
			case 38: // Up
				event.preventDefault();
				targetTag = this._getTitleAtOffset(tagObj, -1);
				if(targetTag) this.selectTag(targetTag);
				break;
			case 40: // Down
				event.preventDefault();
				targetTag = this._getTitleAtOffset(tagObj, 1);
				if(targetTag) this.selectTag(targetTag);
				break;
			case 37: // Left
				event.preventDefault();
				if(hasChildren && isExpanded) {
					this.toggleTag(tagObj);
				} else {
					targetTag = this._getParentTitle(tagObj);
					if(targetTag) this.selectTag(targetTag);
				}
				break;
			case 39: // Right
				event.preventDefault();
				if(hasChildren && !isExpanded) {
					this.toggleTag(tagObj);
				} else {
					targetTag = this._getFirstChildTitle(tagObj);
					if(targetTag) this.selectTag(targetTag);
				}
				break;
			case 36: // Home
				event.preventDefault();
				targetTag = this._getFirstVisibleTitle();
				if(targetTag) this.selectTag(targetTag);
				break;
			case 35: // End
				event.preventDefault();
				targetTag = this._getLastVisibleTitle();
				if(targetTag) this.selectTag(targetTag);
				break;
			case 13: // Enter
			case 32: // Space
				event.preventDefault();
				if(hasChildren) {
					this.toggleTag(tagObj);
				} else {
					this.selectTag(tagObj);
				}
				break;
		}
	}


	/**
	 * Bind the console window events
	 */
	this.redrawDomTree = function() {
		var self = this;
		var clickTimer = null;
		// =========== CONSOLE WINDOW ===========
		// bind the events on console click
		var titleSelector = "#DrawDomTree_Wrapper #DrawDomTree_body .tag_wrapper_title";
		$(titleSelector).off('.ddtNav');

		$(titleSelector).on('click.ddtNav', function() {
			var clicked = this;
			if(clickTimer) {
				clearTimeout(clickTimer);
			}
			clickTimer = window.setTimeout(function() {
				self.toggleTag(clicked);
				clickTimer = null;
			}, 220);
		});

		$(titleSelector).on('dblclick.ddtNav', function() {
			if(clickTimer) {
				clearTimeout(clickTimer);
				clickTimer = null;
			}
			self.selectTag(this);
			if(typeof window.editTag === 'function') {
				window.editTag();
			}
		});

		$(titleSelector).on('mouseover.ddtNav', function() {
			self.toggleSelected($(this), true);
			//self.toggleTagTest(this);
		});

		$(titleSelector).on('mouseout.ddtNav', function() {
			self.toggleSelected($(this), false);
			//self.toggleTag(this);
		});

		$(titleSelector).on('keydown.ddtNav', function(event) {
			self.handleTreeKeyboardNavigation(event, this);
		});
	}

	/**
	 * Adding message to the console log window
	 */
	this.messageConsole_AddMessage = function(message) {
		message = message.split("\n").join('<br/>');
		var msgDiv = $('<div/>').html(message);
		$('#msglog').append(msgDiv);
		// scroll the div to the bottom
		$('#msglog').scrollTop($('#msglog')[0].scrollHeight);
	}

	this.setPrettyConsoleLogs = function(enabled) {
		this.prettyConsoleLogs = !!enabled;
	}

	/**
	 * when you do mouseover (or click) in console, this
	 * returns the coresponding tag element
	 * @property consoleTag - console tag title
	 */
	this.getSelectedElementIndex = function(consoleTag) {
		var index = consoleTag.attr('data-ddt_count');
		return index;
	}


	/**
	 * gets the index of the target div,
	 * and sends a remote command or calls _toggleSelected
	 */
	this.toggleSelected = function(consoleDiv, selected) {
		var index = consoleDiv.attr('data-ddt_count');
		var command = selected ? 'dom_select' : 'dom_deselect';
		// send command to the remote instance
		this.remoteConnectionInstance.msgToServer(command, index);
	}

	/**
	 * ========================================================
	 * CSS window - update functions
	 * ========================================================
	 */

	/**
	 * Request draw CSS style
	 * Step - 1
	 * requests Element's CSS style from the client
	 */
	this.requestGetCSS = function(elementIndex) {
		// type, message
		this.remoteConnectionInstance.msgToServer('dom_get_css', elementIndex);
	}

	/**
	 * Draw CSS style
	 * Step - 3
	 * The console is printing the css style.
	 */
	this._responceCSS = function(cssJSONText) {
		var self = this;
		var cssObj;
		try { cssObj = JSON.parse(cssJSONText); } catch(e) { console.error('Invalid CSS JSON:', e); return; }

		function countDecimals(numText) {
			var p = String(numText).split('.');
			return p.length > 1 ? p[1].length : 0;
		}

		function stepCssNumericValue(text, step) {
			var source = String(text || '');
			var match = source.match(/-?\d*\.?\d+/);
			if(!match) return null;

			var oldNumText = match[0];
			var oldNum = parseFloat(oldNumText);
			if(isNaN(oldNum)) return null;

			var decimals = Math.max(countDecimals(oldNumText), countDecimals(step));
			var nextNum = oldNum + step;
			var nextNumText = decimals > 0 ? nextNum.toFixed(decimals) : String(Math.round(nextNum));
			return source.replace(oldNumText, nextNumText);
		}

		var htmlText = '';
		htmlText += '<div class="styles-toolbar">';
		htmlText += '  <strong class="styles-toolbar__title">Styles</strong>';
		htmlText += '  <input id="styles_filter" class="styles-filter" type="text" placeholder="Filter properties" />';
		htmlText += '</div>';
		htmlText += '<div class="styles-list">';
		for(var key in cssObj) {
			var safeKey = this.escapeHTML(String(key));
			htmlText += '<div class="styles-section">';
			htmlText += '<div class="row row_section"><div class="css_parent">' + safeKey + '</div><span class="css_brace">{</span></div>';

			var subArray = cssObj[key];
			for(var prop in subArray) {
				var safeProp = this.escapeHTML(String(prop));
				var safeVal = this.escapeHTML(String(subArray[prop]));
				htmlText += '<div class="row row_property" data-prop-name="' + safeProp.toLowerCase() + '">';
				htmlText += '  <span class="css_marker"></span>';
				htmlText += '  <div class="css_name">' + safeProp + '</div>';
				htmlText += '  <span class="css_colon">:</span>';
				htmlText += '  <div class="css_val" data-prop="' + safeProp + '" data-prop-lc="' + safeProp.toLowerCase() + '">' + safeVal + '</div>';
				htmlText += '  <span class="css_semicolon">;</span>';
				htmlText += '</div>';
			}
			htmlText += '<div class="row row_property row_property_new">';
			htmlText += '  <span class="css_marker css_marker_new">+</span>';
			htmlText += '  <div class="css_name css_name_new" contenteditable="true" data-role="new-prop" spellcheck="false" data-placeholder="property"></div>';
			htmlText += '  <span class="css_colon">:</span>';
			htmlText += '  <div class="css_val css_val_new" contenteditable="true" data-role="new-val" spellcheck="false" data-placeholder="value"></div>';
			htmlText += '  <span class="css_semicolon">;</span>';
			htmlText += '</div>';
			htmlText += '<div class="row row_section row_section_close"><span class="css_brace">}</span></div>';
			htmlText += '</div>';
		}
		htmlText += '</div>';

		$('#DrawDomTree_styles').html(htmlText);

		$('#styles_filter').on('input', function() {
			var query = $(this).val().toLowerCase().trim();
			$('#DrawDomTree_styles .styles-section').each(function() {
				var section = $(this);
				var visibleCount = 0;
				section.find('.row_property:not(.row_property_new)').each(function() {
					var row = $(this);
					var prop = row.find('.css_val').attr('data-prop-lc') || '';
					var val = row.find('.css_val').text().toLowerCase();
					var match = !query || prop.indexOf(query) >= 0 || val.indexOf(query) >= 0;
					row.toggle(match);
					if(match) visibleCount++;
				});
				section.find('.row_property_new').toggle(!query || visibleCount > 0);
				section.find('.row_section_close').toggle(!query || visibleCount > 0);
				section.toggle(visibleCount > 0 || !query);
			});
		});

		// =====  CSS WINDOW ===========
		// attach click and onBlur events
		// allowing user to edit the fields
		$('#DrawDomTree_styles .row_property:not(.row_property_new)').each(function(el) {
		    var obj = $(this).find('.css_val');
		    obj.attr('contentEditable', 'true');

		    if(typeof obj!='undefined') {
		        obj.focus(function() {
		            obj.addClass('rowEditable');
		            obj.data('initial', obj.text());
		            self.selectElementContents(obj[0]);
		        });

		        obj.blur(function() {
		        	if(obj.data('skipBlurCommit') === true) {
		        		obj.data('skipBlurCommit', false);
		        		obj.removeClass('rowEditable');
		        		return;
		        	}
		            // Get the attribute and the value and request update
		        	obj.removeClass('rowEditable');
		        	var prop = obj.attr('data-prop');
		        	var val = obj.text().trim();
		        	if(val !== '') {
		        		self.requestUpdateStyle(prop, val);
		        	}
		        });

		        obj.keydown(function( event ) {
		        	if ( event.which == 13 ) {
		        		// When Enter is pressed, get the attribute and the value and request update
		        		event.preventDefault();
			        	var prop = obj.attr('data-prop');
			        	var val = obj.text().trim();
			        	if(val !== '') {
			        		self.requestUpdateStyle(prop, val);
			        		obj.data('skipBlurCommit', true);
			        		obj.blur();
			        	}
		        	}
		        	if(event.which == 38 || event.which == 40) {
		        		var step = 1;
		        		if(event.shiftKey) step = 10;
		        		else if(event.altKey) step = 0.1;
		        		if(event.which == 40) step = -step;

		        		var stepped = stepCssNumericValue(obj.text(), step);
		        		if(stepped !== null) {
		        			event.preventDefault();
		        			obj.text(stepped);
		        			var propName = obj.attr('data-prop');
		        			self.requestUpdateStyle(propName, stepped.trim());
		        			self.selectElementContents(obj[0]);
		        		}
		        	}
		        	if(event.which == 9) {
		        		event.preventDefault();
		        		obj.data('skipBlurCommit', true);
		        		obj.blur();
		        	}
		        	if(event.which == 27) {
		        		event.preventDefault();
		        		obj.text(obj.data('initial') || obj.text());
		        		obj.data('skipBlurCommit', true);
		        		obj.blur();
		        	}
		        });

		    }
		});

		$('#DrawDomTree_styles .row_property_new').each(function() {
			var row = $(this);
			var propField = row.find('.css_name_new');
			var valField = row.find('.css_val_new');

			function resetNewRow() {
				propField.text('').removeClass('rowEditable');
				valField.text('').removeClass('rowEditable');
			}

			function commitNewProperty() {
				var prop = propField.text().trim();
				var val = valField.text().trim();
				if(!prop || !val) {
					resetNewRow();
					return;
				}
				self.requestUpdateStyle(prop, val);
				resetNewRow();
			}

			propField.on('focus', function() {
				propField.addClass('rowEditable');
				self.selectElementContents(propField[0]);
			});

			valField.on('focus', function() {
				valField.addClass('rowEditable');
				self.selectElementContents(valField[0]);
			});

			propField.on('blur', function() {
				propField.removeClass('rowEditable');
			});

			valField.on('blur', function() {
				valField.removeClass('rowEditable');
			});

			propField.on('keydown', function(event) {
				if(event.which === 13) {
					event.preventDefault();
					valField.focus();
					self.selectElementContents(valField[0]);
				}
				if(event.which === 186 || event.which === 59) { // ; or :
					event.preventDefault();
					valField.focus();
					self.selectElementContents(valField[0]);
				}
				if(event.which === 9 && event.shiftKey) {
					event.preventDefault();
					propField.blur();
				}
				if(event.which === 27) {
					event.preventDefault();
					resetNewRow();
					propField.blur();
				}
			});

			valField.on('keydown', function(event) {
				if(event.which === 13 || event.which === 186 || event.which === 59) {
					event.preventDefault();
					commitNewProperty();
				}
				if(event.which === 9) {
					event.preventDefault();
					commitNewProperty();
				}
				if(event.which === 27) {
					event.preventDefault();
					resetNewRow();
					valField.blur();
				}
			});
		});
	}

	/**
	 * ========================================================
	 * Update request functions
	 * ========================================================
	 */


	/**
	 * Request updating CSS style request
	 */
	this.requestUpdateStyle = function(prop, val) {
		var msg = {element_index : this.selectedElementIndex, prop: prop, val: val};
		var msgText = JSON.stringify(msg);
		this.remoteConnectionInstance.msgToServer('dom_request_update_style', msgText);
		this.requestGetCSS(this.selectedElementIndex);
	}

	/**
	 * Request updating tag's outer HTML
	 */
	this.requestUpdateOuterTagHTML = function(tagIndex, newOuterTagHTML) {
		newOuterTagHTML = newOuterTagHTML.replace(/\s{2,}/g, '');
		var msg = {element_index : tagIndex, val: newOuterTagHTML};
		var msgText = JSON.stringify(msg);
		this.remoteConnectionInstance.msgToServer('dom_request_update_tag_outer_html', msgText);
	}


	/**
	 *
	 * HELPER FUNCTIONS
	 *
	 */

	this.selectElementContents = function(el) {
	    var range = document.createRange();
	    range.selectNodeContents(el);
	    var sel = window.getSelection();
	    sel.removeAllRanges();
	    sel.addRange(range);
	}

	this.htmlDecode = function(input){
		  var e = document.createElement('div');
		  e.innerHTML = input;
		  return e.childNodes[0].nodeValue;
		}

	/**
	 *
	 */
	this.escapeHTML = function( string )
	{
	    var pre = document.createElement('pre');
	    var text = document.createTextNode(String(string));
	    pre.appendChild(text);
	    return pre.innerHTML;
	}

	this.formatConsoleLogMessage = function(msg) {
		var text = (msg === null || typeof msg === 'undefined') ? '' : String(msg);

		// Detect level prefix sent by client: [warn], [error], [info], [debug]
		var levelMatch = text.match(/^\[(warn|error|info|debug)\] /);
		var level = levelMatch ? levelMatch[1] : 'log';
		var afterLevel = levelMatch ? text.substring(levelMatch[0].length) : text;

		// Detect eval prefix
		var isEval = afterLevel.indexOf('[eval] ') === 0;
		var payload = isEval ? afterLevel.substring(7) : afterLevel;

		var isStructured = payload.indexOf('\n') >= 0 || /^\s*[\[{]/.test(payload);
		var escapedPayload = this.escapeHTML(payload);
		var levelClass = level !== 'log' ? ' console-level-' + level : '';

		if(this.prettyConsoleLogs && isStructured) {
			var evalLabel = isEval ? '<span class="console-log-label">[eval]</span>' : '';
			var badge = '<span class="console-log-badge console-level-badge-' + level + '">' + level + '</span>';
			return badge +
				'<div class="console-log-pretty-wrap' + levelClass + '">' +
					evalLabel +
					'<pre class="console-log-pretty">' + escapedPayload + '</pre>' +
				'</div>';
		}

		var badge = '<span class="console-log-badge console-level-badge-' + level + '">' + level + '</span> ';
		var evalTag = isEval ? '<span class="console-log-label">[eval]</span> ' : '';
		return badge + evalTag + this.escapeHTML(payload);
	}

	/**
	 *
	 * HELPER functions
	 *
	 */

	/**
	 * Nicely  formatting the console output
	 */
	this.formatConsoleMessage = function(msg) {
		if(msg.match('^passphrase') ) {
			newMsg = msg.split('passphrase\s*:').join('');
		}
		msg = '<img src="assets/arrow_right.png"><b>FarJS: </b>' + msg;
		return msg;
	}

}
