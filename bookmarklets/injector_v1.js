// Config parameters
var FarJS_Config = {};

FarJS_Config.baseURL = base_url;
FarJS_Config.basePath = base_path;

// -----
var FarJS_drawDomTree = null;

function FarJS_loadFile(src, type) {
	if(type == 'js') {
		var _my_script=document.createElement('SCRIPT');
		_my_script.type='text/javascript';
		_my_script.src=src;
		document.getElementsByTagName('head')[0].appendChild(_my_script);
	}
	else {
		var _my_script=document.createElement('link');
		_my_script.type = 'text/css';
		_my_script.rel='stylesheet';
		_my_script.href=src;
		document.getElementsByTagName('head')[0].appendChild(_my_script);
	}
}


/**
 * Begin the initialization process.
 * This is the first function called.
 */
function FarJS_Start() {

	// set up the tiny UI
	//var farjs_client_ui = new Farjs_Client_Ui();
	//farjs_client_ui.init()

	//var farJS = new FarJS_SetUp();
	//farJS.init(farjs_messages);
	FarJS_drawDomTree = new DrawDomTree_Client();
	FarJS_drawDomTree.init(farjs_messages, function() {
		//$("#Far_JS_Light_Console_Box").html('<b>conected to farjs server with id: ' + this._connectionID + '</b>');
	}, function() {});

}

FarJS_loadFile('//ajax.googleapis.com/ajax/libs/jquery/1.9.0/jquery.min.js', 'js');
FarJS_loadFile("//" + FarJS_Config.baseURL + ":1337/socket.io/socket.io.js", 'js');

window.setTimeout('loadSupportingModules()', 200);


function loadSupportingModules() {
	//alert('1');
	if(typeof io =='undefined' || typeof $ =='undefiuned') {
		window.setTimeout('loadSupportingModules()', 200);
		return;
	}
	FarJS_loadFile("//" + FarJS_Config.baseURL + FarJS_Config.basePath + "/client/DrawDomTree_Client.js", 'js');
	FarJS_loadFile("//" + FarJS_Config.baseURL + FarJS_Config.basePath + "/shared/farjs_messages.js", 'js');
	FarJS_loadFile("//" + FarJS_Config.baseURL + FarJS_Config.basePath + "/client/farjs.css", "css");
	//FarJS_loadFile("http://" + FarJS_Config.domain + "/client/farjs_client_ui.css", "css");

	// load and initialize the UI
	//FarJS_loadFile("http://" + FarJS_Config.baseURL + FarJS_Config.basePath + "/client/farjs_client_ui.css", "css");
	//FarJS_loadFile("http://" + FarJS_Config.baseURL + FarJS_Config.basePath + "/client/farjs_client_ui.js", "js");


	// wait till all JS libraris are loaded
	//window.setTimeout( 'FarJS_Start()', 500);
	window.setTimeout('startFarJS()', 200);
}

function startFarJS() {
	//alert(2);
	if(typeof farjs_messages == 'undefined' || typeof DrawDomTree_Client == 'undefined') {
		window.setTimeout('startFarJS()', 200);
		return;
	}
	window.setTimeout( 'FarJS_Start()', 200);
}


