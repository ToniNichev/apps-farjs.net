/**
 * DrawDomTree_Client v1.0
 *
 *
 */

function DrawDomTree_Client() {
	this.temp = null;
	this._count = 0;
	this._highlightOverlay = null;
	this._highlightTarget = null;
	this._currentHighlightedTag = null;
	this._eventsStreamEnabled = false;
	this._eventsTargetOnly = false;
	this._eventsSelectedElement = null;
	this._eventsAllowedTypes = {};
	this._eventsHasTypeFilter = false;
	this._eventsHooksInstalled = false;
	this._eventsThrottleByType = {};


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
			    		var Obj;
			    		try { Obj = JSON.parse(message); } catch(e) { console.error('Invalid JSON:', e); break; }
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
				    	case 'dom_events_stream_control':
				    		try {
				    			var streamCfg = typeof message === 'string' ? JSON.parse(message) : message;
				    			self._setEventsStreamConfig(streamCfg || {});
				    		} catch(e) {
				    			self._setEventsStreamConfig({enabled: false});
				    		}
				    		break;
				    	case 'dom_request_update_style':
							// ##########################################
							//
							// ##########################################
			    		try { Obj = JSON.parse(message); } catch(e) { console.error('Invalid JSON:', e); break; }
			    		self.updateStyle(Obj.element_index, Obj.prop, Obj.val);
				    		break;
				    	case 'dom_request_update_tag_outer_html':
							// ##########################################
							//
							// ##########################################
			    		var Obj;
			    		try { Obj = JSON.parse(message); } catch(e) { console.error('Invalid JSON:', e); break; }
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
		this._ensureHighlightOverlay();
		$(window).on('scroll resize', function() {
			self._positionHighlightOverlay();
		});

		/**
		 * Mirror browser console output back to FarJS console.
		 * Captures all common console methods and supports complex objects.
		 */
		var self = this;
		var mirrorMethods = ['log', 'info', 'warn', 'error', 'debug'];
		for(var m = 0; m < mirrorMethods.length; m++) {
			(function(methodName) {
				var oldMethod = console[methodName];
				if(typeof oldMethod !== 'function') return;
				console[methodName] = function() {
					var prefix = methodName === 'log' ? '' : ('[' + methodName + '] ');
					var serialized = self._formatConsoleArguments(arguments);
					farjs_messages.msgToServer('console_log', prefix + serialized);
					oldMethod.apply(console, arguments);
				};
			})(mirrorMethods[m]);
		}

		/**
		 * Runtime Error handler
		 */
		var gOldOnError = window.onerror;
		window.onerror = function myErrorHandler(errorMsg, url, lineNumber) {

		  var fullErrorMsg = errorMsg + "\nurl: " + url + "\nline: " + lineNumber;
		  farjs_messages.msgToServer('runtime_jserror', fullErrorMsg);

		  if (gOldOnError)
		    // Call previous handler.
		    return gOldOnError(errorMsg, url, lineNumber);
		  // Just let default handler run.
		  return false;
		}

		window.addEventListener('unhandledrejection', function(event) {
			var reason = event && event.reason;
			var text = self._formatConsoleArgument(reason);
			farjs_messages.msgToServer('runtime_jserror', 'Unhandled Promise Rejection: ' + text);
		});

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
        var result = [null, true];
        if(obj == null)
            return result;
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

		if(selected) {
			// Always keep exactly one highlighted element.
			this._clearCurrentHighlight();
			selTag.addClass('DrawDomTree_Selected');
			this._currentHighlightedTag = selTag;
			this._eventsSelectedElement = selTag[0];
			this._highlightTarget = selTag;
			this._showHighlightOverlay(selTag);
		}
		else {
			selTag.removeClass('DrawDomTree_Selected');
			// Only clear global highlight if this element is the active one.
			if(this._currentHighlightedTag && this._currentHighlightedTag[0] === selTag[0]) {
				this._currentHighlightedTag = null;
				this._eventsSelectedElement = null;
				this._hideHighlightOverlay();
			}
		}
	}

	this._clearCurrentHighlight = function() {
		if(this._currentHighlightedTag && this._currentHighlightedTag.length) {
			this._currentHighlightedTag.removeClass('DrawDomTree_Selected');
		}
		this._currentHighlightedTag = null;
		this._hideHighlightOverlay();
	}

	this._ensureHighlightOverlay = function() {
		if(this._highlightOverlay && this._highlightOverlay.length) return;
		var existing = $('#FarJS_HighlightOverlay');
		if(existing.length) {
			this._highlightOverlay = existing;
			return;
		}
		this._highlightOverlay = $('<div id="FarJS_HighlightOverlay"></div>');
		$('body').append(this._highlightOverlay);
	}

	this._positionHighlightOverlay = function() {
		if(!this._highlightOverlay || !this._highlightOverlay.length) return;
		if(!this._highlightTarget || !this._highlightTarget.length) return;
		var el = this._highlightTarget[0];
		if(!el || !el.getBoundingClientRect) return;
		var rect = el.getBoundingClientRect();
		if(rect.width <= 0 || rect.height <= 0) {
			this._hideHighlightOverlay();
			return;
		}
		var left = rect.left + window.pageXOffset;
		var top = rect.top + window.pageYOffset;
		this._highlightOverlay.css({
			display: 'block',
			left: left + 'px',
			top: top + 'px',
			width: rect.width + 'px',
			height: rect.height + 'px'
		});
	}

	this._showHighlightOverlay = function(selTag) {
		this._ensureHighlightOverlay();
		this._highlightTarget = selTag;
		this._positionHighlightOverlay();
	}

	this._hideHighlightOverlay = function() {
		if(this._highlightOverlay && this._highlightOverlay.length) {
			this._highlightOverlay.css('display', 'none');
		}
		this._highlightTarget = null;
	}

	this._setEventsStreamConfig = function(cfg) {
		this._eventsStreamEnabled = !!cfg.enabled;
		this._eventsTargetOnly = !!cfg.targetOnly;
		this._eventsAllowedTypes = {};
		this._eventsHasTypeFilter = Object.prototype.hasOwnProperty.call(cfg, 'eventTypes');
		if(this._eventsHasTypeFilter && cfg.eventTypes && cfg.eventTypes.length) {
			for(var t = 0; t < cfg.eventTypes.length; t++) {
				this._eventsAllowedTypes[cfg.eventTypes[t]] = true;
			}
		}
		if(typeof cfg.targetIndex !== 'undefined' && cfg.targetIndex !== null) {
			var selected = this.getDOMObjectFromIndex(cfg.targetIndex);
			this._eventsSelectedElement = selected && selected.length ? selected[0] : null;
		}
		if(this._eventsStreamEnabled) {
			this._installEventsHooks();
		}
	}

	this._installEventsHooks = function() {
		var self = this;
		if(this._eventsHooksInstalled) return;
		this._eventsHooksInstalled = true;

		var eventTypes = [
			'click', 'dblclick', 'mouseover', 'mouseout',
			'focus', 'blur', 'input', 'change',
			'submit', 'keydown', 'keyup'
		];

		function cssPathFor(el) {
			if(!el || !el.tagName) return '';
			var tag = el.tagName.toLowerCase();
			var id = el.id ? ('#' + el.id) : '';
			var cls = '';
			if(el.className && typeof el.className === 'string') {
				cls = '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
			}
			return (tag + id + cls).slice(0, 120);
		}

		function valueFor(el) {
			if(!el) return '';
			if(el.type === 'password') return '••••••';
			var v = '';
			if(typeof el.value === 'string') v = el.value;
			else if(typeof el.textContent === 'string') v = el.textContent.trim();
			return String(v).slice(0, 120);
		}

		function shouldSkip(type, target) {
			if(type !== 'mouseover' && type !== 'mouseout') return false;
			var now = Date.now();
			var key = type + ':' + cssPathFor(target);
			var prev = self._eventsThrottleByType[key] || 0;
			self._eventsThrottleByType[key] = now;
			return (now - prev) < 100;
		}

		function sendEvent(ev) {
			if(!self._eventsStreamEnabled) return;
			if(!ev || !ev.target) return;
			if(self._eventsHasTypeFilter && !self._eventsAllowedTypes[ev.type]) return;
			if(self._eventsTargetOnly) {
				if(!self._eventsSelectedElement) return;
				var selectedEl = self._eventsSelectedElement;
				if(!(selectedEl === ev.target || (selectedEl.contains && selectedEl.contains(ev.target)))) return;
			}
			if(shouldSkip(ev.type, ev.target)) return;

			var payload = {
				type: ev.type,
				target: cssPathFor(ev.target),
				value: valueFor(ev.target),
				time: new Date().toISOString()
			};
			self.remoteConnectionInstance.msgToServer('dom_event_stream_item', JSON.stringify(payload));
		}

		for(var i = 0; i < eventTypes.length; i++) {
			document.addEventListener(eventTypes[i], sendEvent, true);
		}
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
            var cssProperty = styles[q];
            var cssValue = styles.getPropertyValue(cssProperty);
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
		try {
			var result = window.eval(msg);
			if(typeof result !== 'undefined') {
				this.remoteConnectionInstance.msgToServer('console_log', '[eval] ' + this._formatConsoleArgument(result));
			}
		} catch(err) {
			var errText = (err && err.stack) ? err.stack : this._formatConsoleArgument(err);
			this.remoteConnectionInstance.msgToServer('runtime_jserror', errText);
		}
	}

	this._formatConsoleArguments = function(argsLike) {
		var parts = [];
		for(var i = 0; i < argsLike.length; i++) {
			parts.push(this._formatConsoleArgument(argsLike[i]));
		}
		var joined = parts.join(' ');
		if(joined.length > 6000) {
			joined = joined.slice(0, 6000) + ' ...[truncated]';
		}
		return joined;
	}

	this._formatConsoleArgument = function(value) {
		if(value === null) return 'null';
		if(typeof value === 'undefined') return 'undefined';
		if(typeof value === 'string') return value;
		if(typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
		if(typeof value === 'function') {
			return '[Function ' + (value.name || 'anonymous') + ']';
		}
		if(value instanceof Error) {
			return value.stack || (value.name + ': ' + value.message);
		}
		if(typeof Element !== 'undefined' && value instanceof Element) {
			var tag = value.tagName ? value.tagName.toLowerCase() : 'element';
			var id = value.id ? ('#' + value.id) : '';
			var cls = '';
			if(value.className && typeof value.className === 'string') {
				cls = '.' + value.className.trim().split(/\s+/).slice(0, 2).join('.');
			}
			return '<' + tag + id + cls + '>';
		}

		var seen = [];
		try {
			return JSON.stringify(value, function(key, val) {
				if(val && typeof val === 'object') {
					if(seen.indexOf(val) >= 0) return '[Circular]';
					seen.push(val);
				}
				if(typeof val === 'function') {
					return '[Function ' + (val.name || 'anonymous') + ']';
				}
				if(val instanceof Error) {
					return val.stack || (val.name + ': ' + val.message);
				}
				return val;
			}, 2);
		} catch(e) {
			try {
				return Object.prototype.toString.call(value);
			} catch(e2) {
				return '[Unserializable]';
			}
		}
	}

}
