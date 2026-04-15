sap.ui.define(["sap/ui/core/UIComponent", "sap/ui/model/json/JSONModel"], function (UIComponent, JSONModel) {
	"use strict";

	return UIComponent.extend("fiori.ecommerce.Component", {
		metadata: {
			manifest: "json"
		},

		init: function () {
			UIComponent.prototype.init.apply(this, arguments);
			var oModel = new JSONModel();
			oModel.loadData(sap.ui.require.toUrl("fiori/ecommerce/model/products.json"), {}, false);
			oModel.setProperty("/selectedId", null);
			this.setModel(oModel);
		}
	});
});
