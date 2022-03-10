function _ddt() {
    this._count = 0;
    this._objectDOM = null;

	this.traverse = function(element, invoked_func, tagIndex){
		var self = this;
		var result = {};
		var capture = false;
		
		$(element).children().each(function(i,e){
	    	var el = $(e);
	    	if($(e).attr('id') != 'DrawDomTree_Wrapper')
	    	{	    		
	    		var index = self._count;
	    		self._count ++;	

	    		var sub_result = self.traverse($(e), invoked_func, tagIndex);
	    		if(index >= tagIndex) {
		    		result[index] = {'index'	 : index, 
		    						 'tag_data'  : self.tagToObject(el), 
		    						 'inner_tags': sub_result};
	    		}
	    	}
		});
		return result;
	}
	
	this.tagToObject = function(element) {
		var self = this;
		//var result = '';
		// Tag name
		var tagName = element.prop('tagName');
		// Get the inner text
		var tagText = element.clone().children().remove().end().text();
		 		 
		// Get attributes		
		var tagAttributes = {};
				
		element.each(function() {
			$.each(this.attributes, function() {
				// this.attributes contain both the name and value
				if(this.specified && this.value!='') {
					//tagAttributes += this.name + '="' + this.value + '" ';
					tagAttributes[this.name] = this.value;
			    }
			});
		});	
		
		var result = {'tag_name'  : tagName, 
					  'tag_attr'  : tagAttributes, 
					  'inner_text': tagText};
		return result;
	}	


    this._getObjectAtIndex = function (obj, selIndex) {
        index = parseInt(selIndex);
//        var result = obj;
        
        if(obj == null)
            return '';
        var resultHTML = '';
        for(var tagIndex in obj) {
            var tag_index = tagIndex;    
            var tag_inner_tag = obj[tagIndex]['inner_tags'];    
            
            //resultHTML += 'test';
            if(selIndex == tagIndex) {
            console.log("===============================");            
            console.log(">>" + tagIndex);
            console.log(obj[tagIndex]);
            console.log("===============================");            
            }
            //if(index == tagIndex) {
            //    console.log(obj);
            //    return false;
            //}
            // dive deeper
            this._getObjectAtIndex(tag_inner_tag, index);    
        }
    
        return false;
    }

}


var ddt = new _ddt();

ddt._objectDOM = ddt.traverse($('body'), '', 0);
console.log(ddt._objectDOM);
console.log("==========================");
console.log("==========================");
var r = ddt._getObjectAtIndex(ddt._objectDOM, 9);
//console.log("==========================");
