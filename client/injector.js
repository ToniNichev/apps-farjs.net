// #########################################################
// FarJS Injector  1.0
// !!! Retired! Use bookmarklets/injector_v1.js instead !!!
// #########################################################


var FarJS_Config = {};
FarJS_Config.domain = 'farjs.net';


if(typeof($) == 'undefined') {
	// Loads jQuery if it is not defined
	document.write('<script type="text/javascript" src="http://ajax.googleapis.com/ajax/libs/jquery/1.9.0/jquery.min.js"></script>');
}
document.write('<script type="text/javascript" src="http://' + FarJS_Config.domain + ':1337/socket.io/socket.io.js"></script>');

document.write('<script type="text/javascript" src="http://' + FarJS_Config.domain + '/client/DrawDomTree_Client.js"></script>');

document.write('<script type="text/javascript" src="http://' + FarJS_Config.domain + '/shared/farjs_messages.js"></script>');
document.write('<script type="text/javascript" src="http://' + FarJS_Config.domain + '/client/farjs.js"></script>');
