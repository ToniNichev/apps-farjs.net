// FarJS Bookmarklet Injector v1
// Dynamically loads all required dependencies and bootstraps the remote debugging client.

var FarJS_Config = {};

FarJS_Config.baseURL = base_url;
FarJS_Config.basePath = base_path;

var FarJS_drawDomTree = null;

function FarJS_loadFile(src, type) {
	if(type == 'js') {
		var el = document.createElement('script');
		el.type = 'text/javascript';
		el.src = src;
		document.getElementsByTagName('head')[0].appendChild(el);
	}
	else {
		var el = document.createElement('link');
		el.type = 'text/css';
		el.rel = 'stylesheet';
		el.href = src;
		document.getElementsByTagName('head')[0].appendChild(el);
	}
}

function FarJS_Start() {
	FarJS_drawDomTree = new DrawDomTree_Client();
	FarJS_drawDomTree.init(farjs_messages, function() {}, function() {});
}

FarJS_loadFile('//ajax.googleapis.com/ajax/libs/jquery/1.9.0/jquery.min.js', 'js');
FarJS_loadFile("//" + FarJS_Config.baseURL + "/socket.io/socket.io.js", 'js');

window.setTimeout(function() { loadSupportingModules(); }, 200);

function loadSupportingModules() {
	if(typeof io === 'undefined' || typeof $ === 'undefined') {
		window.setTimeout(function() { loadSupportingModules(); }, 200);
		return;
	}
	FarJS_loadFile("//" + FarJS_Config.baseURL + FarJS_Config.basePath + "/client/DrawDomTree_Client.js?v=5", 'js');
	FarJS_loadFile("//" + FarJS_Config.baseURL + FarJS_Config.basePath + "/shared/farjs_messages.js", 'js');
	FarJS_loadFile("//" + FarJS_Config.baseURL + FarJS_Config.basePath + "/client/farjs.css?v=7", "css");

	window.setTimeout(function() { startFarJS(); }, 200);
}

function startFarJS() {
	if(typeof farjs_messages === 'undefined' || typeof DrawDomTree_Client === 'undefined') {
		window.setTimeout(function() { startFarJS(); }, 200);
		return;
	}
	window.setTimeout(function() { FarJS_Start(); }, 200);
}
