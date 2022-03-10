/**
 * DrawDomTree_Client v1.0
 *
 *
 */

function DrawDomTree_Client() {
	this.temp = null;
	this._count = 0;


    this._objectFromDOM = null; // do not set or change. Call buildObjectFromDOM() to set it.
    this._buildObjectFromDOM_count = 0; // internal counter. Do not modify!
    this._selectedDOMObjectFromIndex = null;

    this._connectionID = null; // stores the conection id

	this._traverseFoundTag = null;
	this.remoteConnectionInstance = null;
	this.selectedElementIndex = null;
	this.onMessageFromServer = null;
	this.onMessageSentToServer = null;

	/**
	 *
	 */
	this.init = function(_remoteConnectionInstance, _onMessageFromServer, _onMessageSentToServer) {
		var self = this;
		this.remoteConnectionInstance = _remoteConnectionInstance;
		this.onMessageFromServer = _onMessageFromServer;
		this.onMessageSentToServer = _onMessageSentToServer;

		this.remoteConnectionInstance.init(
				/**
				 * On message received from the server
				 */
				function(from, to, type, message) {
					switch(type) {
						case 'eval':
							// ##########################################
							//
							// ##########################################
							self.evalMessage(message);
							break;
						case 'server_send_sosket_id':
							// ##########################################
							// on connected show connection id
							// ##########################################
							//alert("Connection ID: " + message);
							self._connectionID = message;

							var passphrase = window.prompt("Choose passphrase ?","");
							if(passphrase == null)
								return;
							self.sendPassphrase(passphrase);
							alert("Connected!");
							//window.setTimeout("$('#Far_JS_Light_Console').addClass('Far_JS_small')", 2000);
							break;

				    	case 'dom_request_send_generated_source_code':
							// ##########################################
				    		// Returns generated source code
							// ##########################################
				    		var txt = $('body').html();
				    		self.remoteConnectionInstance.msgToServer('dom_sending_generated_source_code', txt);
				    		break;


				    	case 'handshake':
				    	case 'dom_request_send_dom_tree_object':
							// ##########################################
				    		// on connected to the console, send the DOM tree
							// ##########################################
				    		var consoleHTML = self.buildObjectFromDOM();
				    		self.remoteConnectionInstance.msgToServer('dom_sending_dom_tree_object', consoleHTML);
				    		break;
				    	case 'dom_request_send_sub_dom_tree_object':
							// ##########################################
							//
							// ##########################################
				    		var Obj = JSON.parse(message);
				    		var sub_dom_obj = self.getObjectAtIndex(Obj.element_index);
				    		// send the response
				    		var responseMsg = {element_index : Obj.element_index, sub_dom_obj: sub_dom_obj};
				    		responseMsg = JSON.stringify(responseMsg);
				    		self.remoteConnectionInstance.msgToServer('dom_sending_sub_dom_tree_object', responseMsg);
				    		break;
				    	case 'dom_select':
							// ##########################################
							//
							// ##########################################
				    		self._toggleSelected(message, true);
				    		break;
				    	case 'dom_deselect':
							// ##########################################
							//
							// ##########################################
				    		self._toggleSelected(message, false);
				    		break;
				    	case 'dom_get_css':
							// ##########################################
							//
							// ##########################################
				    		self._getCSS(message);
				    		break;
				    	case 'dom_request_update_style':
							// ##########################################
							//
							// ##########################################
				    		Obj = JSON.parse(message);
				    		self.updateStyle(Obj.element_index, Obj.prop, Obj.val);
				    		break;
				    	case 'dom_request_update_tag_outer_html':
							// ##########################################
							//
							// ##########################################
				    		var Obj = JSON.parse(message);
				    		self.updateOuterTagHTML(Obj.element_index, Obj.val);
				    		// Update the tree object
				    		self.buildObjectFromDOM();
				    		// Get the new sub object at specified index
				    		var updatedSubObject = self.getObjectAtIndex(Obj.element_index);
				    		self.remoteConnectionInstance.msgToServer('dom_sending_sub_tree_object', updatedSubObject);
				    		break;
					}

					// pass to the callback function if defined
					if(self.onMessageFromServer != null)
						self.onMessageFromServer(from, to, type, message);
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

		/**
		 * Capturing console log.
		 * i.e. console.log("Test");
		 */
		var self = this;
		var oldLog = console.log;
		console.log = function (message) {
			var strMessage = message;
			if(typeof(message) == 'object') {
				strMessage = objToString(message);
			}
			farjs_messages.msgToServer('console_log', strMessage);
		    oldLog.apply(console, arguments);
		}

		/**
		 * Runtime Error handler
		 */
		var gOldOnError = window.onerror;
		// Override previous handler.
		window.onerror = function myErrorHandler(errorMsg, url, lineNumber) {

		  var errorMsg = errorMsg + "\nurl: " + url + "\nline: " + lineNumber;
		  farjs_messages.msgToServer('runtime_jserror', errorMsg);

		  if (gOldOnError)
		    // Call previous handler.
		    return gOldOnError(errorMsg, url, lineNumber);
		  // Just let default handler run.
		  return false;
		}

	};

	this.sendPassphrase = function (passphrase) {
		this.remoteConnectionInstance.msgToServer('client_send_passphrase', {passphrase: passphrase});
	}

    /**
     * Builds object representing the DOM tree,
     * sets this._objectFromDOM and returns it
     *
     */
    this.buildObjectFromDOM = function() {
    	this._buildObjectFromDOM_count = 0;
        this._objectFromDOM = this._buildObjectFromDOM($('body'));
        return this._objectFromDOM;
    }

    /**
     *
     * result = {'index': index,
     * 			 'tag_name'  : tagName,
     * 			 'tag_attr'  : {attrName: attrValue},
     *           'text_content' : textContent,
     *
     *           'inner_tags': sub_result
     *           };
     * @param object element - jQuery element
     */
	this._buildObjectFromDOM = function(element) {
		var self = this;
		var result = {};
		var capture = false;

		var childNodes = $(element)[0].childNodes;
		for(var c=0;c<childNodes.length;c++) {

			var jsEl = childNodes[c];
	    	var jQueryEl = $(jsEl);
	    	if(jQueryEl.attr('id') != 'DrawDomTree_Wrapper')
	    	{
	    		var index = self._buildObjectFromDOM_count;
	    		self._buildObjectFromDOM_count ++;
                // recursive
	    		var sub_result = self._buildObjectFromDOM(jQueryEl);
	    		// gets tag details
	    		var tag_data = self._tagToObjectOfProperties(jQueryEl);
				result[index] = {'index'	   : index,
				                 'tag_name'     : tag_data.tagName,
				                 'text_content' : tag_data.textContent,
				                 'tag_attr'     : tag_data.tagAttr,
								 'inner_tags'  : sub_result};
	    	}
		}
		return result;
	}

	this._tagToObjectOfProperties = function(element) {
		var self = this;
		var result = {'tagName': null,
		              'tagAttr': null,
		              'textContent' : null
		             };
		// Tag name
		result.tagName = element[0].nodeName;
        // Text Content
        result.textContent = element[0].textContent;
        // if this is a text node, return
		if(result.tagName == '#text' || result.tagName == '#comment') {
		  return result;
		 }
		// Get the inner text
		//var tagText = element.clone().children().remove().end().text();
		//var tagText = element[0].innerHTML;

		// Get attributes
		var tagAttributes = {};

		element.each(function() {
			$.each(this.attributes, function() {
				if(this.value!='') {
					tagAttributes[this.name] = this.value;
			    }
			});
		});

        result.tagAttr = tagAttributes;

		return result;
	}

    /**
     * Returns the JS object at specified index
     *
     *
     */
    this.getObjectAtIndex = function(selIndex) {
        var result = this._getObjectAtIndex(this._objectFromDOM, selIndex);
        return result[0];
    }

    /**
     *
     *
     */
    this._getObjectAtIndex = function (obj, selIndex) {
        // sets result to [null - no object, true - means continue traversing]
        var result = [null, true];
        if(obj == null)
            return '';
        for(var tagIndex in obj) {
            var tag_index = tagIndex;
            var tag_name = obj[tagIndex]['tag_name'];
	        if(tag_name == '#text') {
	        	continue;
	        }
            var tag_inner_tag = obj[tagIndex]['inner_tags'];
            // when selected index is reached, return the object, and set
            // the second parameter to false to stop the recursion.
            if(selIndex == tagIndex) {
                return [obj[tagIndex], false];
            }
            result = this._getObjectAtIndex(tag_inner_tag, selIndex);
            // if second return param is false, stop recursion
            if(result[1] == false) {
                return result;
            }
        }
        return result;
    }

	/**
	 * Returns the DOM object from selected index
	 * @param selIndex - selected index
	 */

    this.getDOMObjectFromIndex = function(selIndex) {
        this._getDOMObjectFromIndex_count = 0;
        this._selectedDOMObjectFromIndex = null;
        this._getDOMObjectFromIndex($('body'), selIndex);
        return this._selectedDOMObjectFromIndex;
    }

    /**
     *
     */
	this._getDOMObjectFromIndex = function(element, selIndex) {
		var self = this;
		var result = {};
		var capture = false;

		var childNodes = $(element)[0].childNodes;
		for(var c=0;c<childNodes.length;c++) {
			var jsEl = childNodes[c];
	    	var jQueryEl = $(jsEl);

			if(jsEl.tagName == '#text') {
				continue;
			}
    		if(self._getDOMObjectFromIndex_count == selIndex) {
                self._selectedDOMObjectFromIndex = jQueryEl;
                return false;
    		}
    		self._getDOMObjectFromIndex_count ++;

    		var result = self._getDOMObjectFromIndex(jQueryEl, selIndex);
    		if(result == false  || self._selectedDOMObjectFromIndex != null)
    		 return false;

		}

	}


	this._getDOMObjectFromIndex_bkp = function(element, selIndex){
		var self = this;

		$(element).children().each(function(i,e){
	    	var el = $(e);
	    	if($(e).attr('id') != 'DrawDomTree_Wrapper')
	    	{
	    		if(self._getDOMObjectFromIndex_count == selIndex) {
                    self._selectedDOMObjectFromIndex = el;
                    return false;
	    		}
	    		self._getDOMObjectFromIndex_count ++;

	    		var result = self._getDOMObjectFromIndex(el, selIndex);
	    		if(result == false  || self._selectedDOMObjectFromIndex != null)
	    		 return false;
	    	}
		});

	}














	/**
	 *
	 */
	this.getTagHolderForElementIndex = function(index) {
		var obj = farJS.drawDomTree.getDOMObjectFromIndex(index);
		var result = farJS.drawDomTree.tagToObject(obj);
		//endTagHolder
		return result;
	}


	/**
	 * Finds selected tag by the index provided,
	 *   and marks/unmarks it.
	 */
	this._toggleSelected = function(tagIndex, selected) {

		var selTag = this.getDOMObjectFromIndex(tagIndex);
		if(typeof(selTag)=='undefined' || selTag==null) {
			return;
		}

		if(selected)
			selTag.addClass('DrawDomTree_Selected');
		else
			selTag.removeClass('DrawDomTree_Selected');
	}

	/**
	 * Returns the computed tag style
	 */
	this.getComputedCSS = function(element) {
		if(typeof(element)=='undefined' || element==null || element[0].nodeName == '#comment') {
			return;
		}
		var elem = element[0];
        var styles = window.getComputedStyle(elem);
        var computed = {};

        for(var q = 0;q < styles.length;q++) {
            cssProperty = styles[q];
            cssValue = styles.getPropertyValue(cssProperty);
            computed[cssProperty] = cssValue;
        }

        return computed;
	}

	/**
	 * Gets the CSS properties of the parent tag
	 */
	this.getCSSPropertyParent = function(target, property) {
	    var initialVal = target.css(property);
	    while (target.length > 0) {
	        var parent = target.parent();
	        if (parent.length > 0) {
	        	try {
	        		var parentVal = $(parent).css(property);
	        		if (parentVal != initialVal) break;
	        	}catch(err) {
	        		// property not supported
	        	}
	        }
	        target = parent;
	    }
	    return target;
	}


	/**
	 * ========================================================
	 * Update functions
	 * ========================================================
	 */

	/**
	 * Draw CSS style
	 * Step - 2
	 * The client is retrreiving the CSS style for the element with index: elementIndex
	 */
	this._getCSS = function(elementIndex) {
		var element = this.getDOMObjectFromIndex(elementIndex);
		// gets the css styles
		var consoleCssObj = this._getCSSObjForElement(element);
		this.remoteConnectionInstance.msgToServer('dom_get_css', consoleCssObj);
	}


	/**
	 * Returns the css styles as an JS Object
	 */
	this._getCSSObjForElement = function(element) {
		// get element styles
		var styles = this.getComputedCSS(element);

		// get the parent elements from where styles are inherited
		var parentsList = {};
		for(var key in styles) {
			var property = styles[key];
				var parentEl = this.getCSSPropertyParent(element, key);
				var pID = typeof(parentEl.attr('id'))=='undefined' ? 'other' : parentEl.attr('id');

				if(typeof(parentsList[pID]) == 'undefined') {
					parentsList[pID] = {};
				}

				parentsList[pID][key] = property;
		}
		return JSON.stringify(parentsList);
	}


	/**
	 * Updates CSS style for tag specified by element_index
	 */
	this.updateStyle = function(element_index, prop, val) {
		var selTag = this.getDOMObjectFromIndex(element_index);
		selTag.css(prop, val);
	}

	/**
	 * Updates Tag's outer HTML
	 */
	this.updateOuterTagHTML = function(tagIndex, outerHTML) {
	    var obj = this.getDOMObjectFromIndex(tagIndex);
	    obj[0].outerHTML = outerHTML;
	}


	/**
	 * ========================================================
	 * Helper Functions
	 * ========================================================
	 */

	/**
	 * Execute commands
	 */
	this.evalMessage = function(msg) {
		window.eval(msg);
	}

	/**
	 * Converts object to string.
	 * Usefull to translate the objects into strings and sends them to the console
	 * @param obj
	 * @returns {String}
	 *
	 * @todo: Check why JSON.stringify is not working
	 */
	function objToString (obj) {
	    var str = '';
	    for (var p in obj) {
	        if (obj.hasOwnProperty(p)) {
	            str += p + '::' + obj[p] + '\n';
	        }
	    }
	    return str;
	}

}
