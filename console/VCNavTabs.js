/**
 * VCNavTabs V1.0
 *
 * @autor toni.nichev@gmail.com
 *
 */


var VCNavTabs = function(){};

(function() {
	VCNavTabs.prototype = {
			
			targetElement: null,
			onTabClick: null,
			onMouseOverTab: null,
			_prevTabIndex: 0,
			
			init: function(args) {
				var self = this;
				for(var param in args) {
					if(args.hasOwnProperty(param)) {
						this[param] = args[param];
					}
				}		
				// attach events
				this.targetElement.find('li').each(function(i) {
					self.targetElement.find('li').eq(i).click(function() {
						if(self.isTabDisabled(i)) {
							return false;
						}
						self.setActiveTab(i);
						if(self.onTabClick != null) {
							self.onTabClick(i);
						}
					})
					
					self.targetElement.find('li').eq(i).mouseover(function() {
						if(self.isTabDisabled(i)) {
							return;
						}
						if(self.onMouseOverTab != null) {
							self.onMouseOverTab(i);
						}
					})
				});
			},
			
			isTabDisabled: function(i) {
				var tab = this.targetElement.find('li').eq(i);
				return tab.hasClass('tab-disabled');
			},

			setTabDisabled: function(i, disabled) {
				var tab = this.targetElement.find('li').eq(i);
				tab.toggleClass('tab-disabled', !!disabled);
				tab.attr('aria-disabled', !!disabled);
			},
			
			setActiveTab: function(i) {
				if(this.isTabDisabled(i)) {
					return;
				}
				this.targetElement.find('li').eq(this._prevTabIndex).removeClass('active');
				this.targetElement.find('li').eq(i).addClass('active');
				this._prevTabIndex = i;				
			}
	}

})($);
