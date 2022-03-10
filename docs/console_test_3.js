function _ddt() {
    this._count = 0;
    this._objectFromDOM = null; // do not set or change. Call buildObjectFromDOM() to set it.
    this._selectedDOMObjectFromIndex = null;


    /**
     * Builds object representing the DOM tree, 
     * sets this._objectFromDOM and returns it
     *
     */
    this.buildObjectFromDOM = function() {
        this._objectFromDOM = this._buildObjectFromDOM($('body'));    
        return this._objectFromDOM;
    }

	this._buildObjectFromDOM = function(element){
		var self = this;
		var result = {};
		var capture = false;
		
		$(element).children().each(function(i,e){
	    	var el = $(e);
	    	if($(e).attr('id') != 'DrawDomTree_Wrapper')
	    	{	    		
	    		var index = self._count;
	    		self._count ++;	

	    		var sub_result = self._buildObjectFromDOM($(e));
				result[index] = {'index'	 : index, 
								 'tag_data'  : self._tagToObject(el), 
								 'inner_tags': sub_result};
	    	}
		});
		return result;
	}
	
	this._tagToObject = function(element) {
		var self = this;
		//var result = '';
		// Tag name
		var tagName = element.prop('tagName');
		// Get the inner text
		var tagText = element.clone().children().remove().end().text();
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
		
		var result = {'tag_name'  : tagName, 
					  'tag_attr'  : tagAttributes, 
					  'inner_text': tagText};
		return result;
	}	

    /**
     * Returns the object at specified index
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
    
    
    this.getDOMObjectFromIndex = function(selIndex) {
        this._getDOMObjectFromIndex_count = 0;
        this._selectedDOMObjectFromIndex = null;
        this._getDOMObjectFromIndex($('body'), selIndex);    
        return this._selectedDOMObjectFromIndex;
    }


	this._getDOMObjectFromIndex = function(element, selIndex){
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

	    		self._getDOMObjectFromIndex($(e), selIndex);
	    	}
		});
	}

}


var ddt = new _ddt();

ddt.buildObjectFromDOM();

console.log("==========================");
console.log("==========================");
var o = ddt.getDOMObjectFromIndex(9);

console.log(o.html());

//var r = ddt.getObjectAtIndex(6);
//var r = ddt.getObjectAtIndex(10);
//console.log(r);



