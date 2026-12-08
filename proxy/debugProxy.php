<?php


class debugProxy {
	private $settings;

	private $proxy_prefix='';
	private $url = '';
	private $original_url = '';

	public function __construct() {
	}

	// Config
	private $ignoreDomain = 'localhost'; // !!! small letter only. Everything will be evaluated against strtolower($url)


	public function proxyTheRequest($url) {
		$code = $this->_loadResourse($url);
		$pattern = '/<script src=("|\')(((?!http|"|\'|\/\/).)*)("|\')/i';
		$match = '<script src=$1http://' . $url . '/$2$4';
		$code = preg_replace( $pattern, $match, $code);

		$pattern = '/<link href=("|\')(((?!http|"|\'|\/\/).)*)("|\')/i';
		$match = '<link href=$1http://' . $url . '/$2$4';
		$code = preg_replace( $pattern, $match, $code);		

		$resultCode = $this->injectFarjs($code);
		echo $resultCode;
	}


	private function injectFarjs($code) {
		$farjsCode = '<script>alert("FarJS is loaded! !!! Warning this is not the actual website !!! This is FarJS, the debugging console and it should be used only that way. If you are not sure what you are doing, do not proceed. If you followed link from an email or someone asked you to open this URL you should close the browser immediately. For more info of how to use FarJS visit: https://farjs.net/console/?tab=about");base_url = "farjs.net"; base_path = "";</script><script src="//farjs.net/bookmarklets/injector_v1.js?v=7"></script>';
		$result = str_replace("</body>", $farjsCode, $code);
		return $result;
	}

/*

javascript:(function(){ base_url = 'farjs.net'; base_path = ''; var _my_script=document.createElement('SCRIPT'); _my_script.type='text/javascript'; _my_script.src='http://farjs.net/bookmarklets/injector_v1.js?v=7'; document.getElementsByTagName('head')[0].appendChild(_my_script);})()

*/


	/**
	 *
	 * @param string $url
	 * @return string $result['response']
	 */
	private function _loadResourse($url) {


		$this->original_url = $url;


		$curl = new CurlWrapper();


		/**
		 *
		 * MAKING THE CURL REQUEST
		 *
		 */
		$result = $curl->request($url);		
		//echo '<textarea>' . $result['response']. '</textarea>';die;

		return $result['response'];
	}


	/**
	 *
	 * @return string
	 */
	function getSessionFileName() {

		return 'ui/sessions/1.txt';

	}

	/**
	 *
	 */
	 function settingsDataToObj($settingsData) {
	 	$settings = new stdClass();
	 	foreach($settingsData as $d) {
	 		$_name =$d['name'];
	 		$_val =$d['val'];
	 		$settings->$_name = $_val;

	 	}
	 	return $settings;
	 }

}



