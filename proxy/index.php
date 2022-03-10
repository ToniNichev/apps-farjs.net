<?php
require_once('CurlWrapper.php');
require_once ('debugProxy.php');

if(array_key_exists('farjs_url', $_POST) && isset($_POST['farjs_token']) ) {

	$url = $_POST['farjs_url'];

	// validate the token
	$token = $_POST['farjs_token'];
	$token_parts = explode('_', $token);
	$token_value = $token_parts[0];
	$token_time  = $token_parts[1];
	if($token_time + 60 > time()) {
		$new_token = md5('akslgfawer' . $token_time . '11384');
		if($new_token != $token_value)
			header('Location: http://farjs.net/proxy?farjs_msg=Invalid token!');	
	}
	else {
		header('Location: http://farjs.net/proxy?farjs_msg=Token expired!');
	}


	$params = array();
	foreach($_GET as $key => $val) {
		if($key != 'farjs_url' && $key !='farjs_token' && $key !='farjs_msg')
			$params[] = '&' . $key .'=' . $val;
	}

	$all_params = implode('', $params); 
	$url = $url . $all_params;
	//die(">>" . $url);

	$proxy = new debugProxy();
	$proxy->proxyTheRequest($url);

}
else {
	$token = md5('akslgfawer' . time() . '11384') . '_' . time();
?>



<!DOCTYPE html>
<html>
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<meta id="meta" name="viewport" content="width=device-width, user-scalable=no, initial-scale=1" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black" />



<meta name="description" content="Remote debugging console for mobile devices. Debug JavaScript CSS HTML on mobile devices. Debugging on Android iPhone Blackberry. window phones. Debugging web views on native apps.">

<!--
	Hello mobile developers!
	I know that there are a lot of native ways to do mobile debugging, but sometime we need to quickly check something,
	or alter CSS or fix JavaScript errors, and in that case using farJS is the fastest way.

	FarJS is debugging console for mobile devices,
	that is aiming to help mobile developers to get debugging capabilities close to firebug, or other browser debugging tools.

	How to use it:
	- In order to use FarJS, its JavaScript library should be inserted in the site that is going to be debugged, usually on a mobile device.
	The easiest way to do that (if you don't have access to site's source code) is by using FarJS bookmarklet.

	There are various ways to add bookmarklets, on different devices.
	The easiest way if the device supports it is just to drag the "FarJS Injector" link to your bookmarklets,
	as it's been done in desktop browserrs like Firefox and Chrome.
	For more information of how to add bookmarklets on specific device, you could google 'adding bookmarklets on htc one' for example.

		Toni Nichev.
 -->
<title>
	remote debugging console
	Debug JavaScript HTML CSS
</title>

<link href="../main.css" rel="stylesheet" />

<script>

function onloadFunction() {
	document.getElementById('big_buttons_wrapper').className='component_big pannel';
	//document.getElementById("linkTag").href = injectorScript;
	//document.getElementById("txt").value = injectorScript;

	//document.getElementById("btn_console").href = "javascript: window.location='http://" + base_url + base_path + "/console'"
}

function submitForm() {
	fr.submit();
}

function showHelp() {
	window.location = '//farjs.net/console/?tab=about';
}

</script>

<style>
	#big_buttons_wrapper {
		width:auto;
		margin-left: 100px;
		margin-right: 100px;		
	}

	#big_buttons_wrapper input {
		width:70%;

		height: 28px;
	}

	#big_buttons_wrapper a {
		width:40px;
	}


input {
    -moz-border-bottom-colors: none;
    -moz-border-left-colors: none;
    -moz-border-right-colors: none;
    -moz-border-top-colors: none;
    background-color: white;
    background-image: linear-gradient(to bottom, #FFFFFF, #C0F7FF);
    background-repeat: repeat-x;
    border-color: rgba(0, 0, 0, 0.1) rgba(0, 0, 0, 0.1) #B3B3B3;

    border-radius: 4px 4px 4px 4px;
    border-style: solid;
    border-width: 1px;
    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.2) inset, 0 1px 2px rgba(0, 0, 0, 0.05);
    color: #333333;
    cursor: pointer;
    display: inline-block;
    font-size: 14px;
    line-height: 20px;
    margin-bottom: 0;
    padding: 4px 12px;
    text-align: center;
    text-shadow: 0 1px 1px rgba(255, 255, 255, 0.75);
    vertical-align: middle;
	width:260px;
	height:25px;
}

input:hover {
	background-color: #white;
	background-image: linear-gradient(to bottom, #C0F7FF, #FFFFFF);
    background-position: 0 -15px;
	transition: background-position 0.3s linear 0s;
}

#big_buttons_wrapper {
	min-width: auto;
	min-height: 150px;
}

@media screen and (max-width: 600px) {
	#big_buttons_wrapper {	
		min-height: 350px;
	}
}

</style>

</head>
<body onload="onloadFunction()">

	<script>
	  (function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
	  (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
	  m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
	  })(window,document,'script','//www.google-analytics.com/analytics.js','ga');

	  ga('create', 'UA-50394681-1', 'farjs.net');
	  ga('send', 'pageview');	

	  // -----
	    <?php
	    if(isset($_GET['farjs_msg'])) {
	    	echo 'alert("' . $_GET['farjs_msg'] . '")';
	    }
	    ?>
	</script>

	<div id="contents_wrapper">
		<a class="btn" id='btn_help' onclick="showHelp()" href="#" title="How to use it?"><b>Help</b></a>
		
		<form method="POST" action="." id="fr">
			<div id="big_buttons_wrapper" class="component_small pannel">			
				<input type="text" class="" name="farjs_url" id="url">
				<input type="hidden" name="farjs_token" value="<?php echo $token ?>">
				<a class="btn" onclick="submitForm();false" href="#">GO</a>
				<br>
				<span>Open this page on your moblile device.</span>
				<div style="font-size: 10px">
							<br>
							<span>
								1. Enter the url of the site that you would like to debug.<br>
								2. Select passcode when prompted i.e."15775421s2f"<br>	
								3. Navigate in your desktop to farjs.net/console and enter the same passphrase that you entered above.
							</span>
				</div>					
			</div>
		</form>

	</div>

	

	<div id="footer">
		Farjs 2.0 Beta. The debugging Java Script, CSS and HTML console.
	</div>

</body>
</html>
<?php	
}
?>