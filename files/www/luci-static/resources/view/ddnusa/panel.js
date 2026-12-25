'use strict';
'require view';

return view.extend({
	render: function() {
		window.location.replace('/');
		return E([]);
	}
});
