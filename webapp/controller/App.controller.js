sap.ui.define(
	[
		"sap/ui/core/mvc/Controller",
		"sap/m/MessageBox",
		"sap/m/Dialog",
		"sap/m/Button",
		"sap/m/Label",
		"sap/m/Input",
		"sap/m/VBox",
		"sap/m/List",
		"sap/m/CustomListItem",
		"sap/m/HBox",
		"sap/m/Text",
		"sap/m/Title",
		"sap/m/MessageToast"
	],
	function (Controller, MessageBox, Dialog, Button, Label, Input, VBox, List, CustomListItem, HBox, Text, Title, MessageToast) {
		"use strict";
		var INITIAL_VISIBLE_COUNT = 5;
		var PRODUCTS_STORAGE_KEY = "fiori.ecommerce.produtos";

		return Controller.extend("fiori.ecommerce.controller.App", {
			onInit: function () {
				var oModel = this.getView().getModel();
				this._loadProductsFromStorage();
				oModel.setProperty("/visibleCount", INITIAL_VISIBLE_COUNT);
				oModel.setProperty("/searchTerm", "");
				oModel.setProperty("/cartItems", []);
				oModel.setProperty("/cartTotalCount", 0);
				this._refreshVisibleProducts();
			},

			_loadProductsFromStorage: function () {
				var oModel = this.getView().getModel();
				if (!window.localStorage) {
					return;
				}

				try {
					var sStoredProducts = window.localStorage.getItem(PRODUCTS_STORAGE_KEY);
					if (!sStoredProducts) {
						// Primeiro uso: persiste o catálogo inicial vindo do JSON.
						this._saveProductsToStorage(oModel.getProperty("/produtos") || []);
						return;
					}

					var aStoredProducts = JSON.parse(sStoredProducts);
					if (Array.isArray(aStoredProducts)) {
						oModel.setProperty("/produtos", aStoredProducts);
					}
				} catch (oError) {
					// Se o storage estiver inválido/corrompido, mantém os dados padrão.
				}
			},

			_saveProductsToStorage: function (aProdutos) {
				if (!window.localStorage) {
					return;
				}

				try {
					window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(aProdutos || []));
				} catch (oError) {
					// Silencia falha de quota/permissão para não quebrar a UI.
				}
			},

			_setProducts: function (aProdutos) {
				var oModel = this.getView().getModel();
				oModel.setProperty("/produtos", aProdutos);
				this._saveProductsToStorage(aProdutos);
			},

			formatMoney: function (vPreco) {
				if (vPreco === undefined || vPreco === null || vPreco === "") {
					return "";
				}
				var n = Number(vPreco);
				if (isNaN(n)) {
					return String(vPreco);
				}
				return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
			},

			onSearchLiveChange: function (oEvent) {
				this._applyProductFilter(oEvent.getParameter("newValue"));
			},

			onSearch: function (oEvent) {
				this._applyProductFilter(oEvent.getParameter("query"));
			},

			_applyProductFilter: function (sQuery) {
				this.getView().getModel().setProperty("/searchTerm", (sQuery || "").trim());
				this._refreshVisibleProducts();
			},

			_refreshVisibleProducts: function () {
				var oModel = this.getView().getModel();
				var aProdutos = oModel.getProperty("/produtos") || [];
				var sSearchTerm = String(oModel.getProperty("/searchTerm") || "").toLowerCase();
				var iVisibleCount = Number(oModel.getProperty("/visibleCount") || INITIAL_VISIBLE_COUNT);
				iVisibleCount = Math.max(INITIAL_VISIBLE_COUNT, iVisibleCount);

				var aFiltrados = aProdutos.filter(function (oProduto) {
					if (!sSearchTerm) {
						return true;
					}
					return String(oProduto.nome || "").toLowerCase().indexOf(sSearchTerm) !== -1;
				});

				oModel.setProperty("/visibleCount", iVisibleCount);
				oModel.setProperty("/visibleProdutos", aFiltrados.slice(0, iVisibleCount));
				oModel.setProperty("/canShowMore", aFiltrados.length > iVisibleCount);
				oModel.setProperty("/canShowLess", iVisibleCount > INITIAL_VISIBLE_COUNT);
			},

			onShowMore: function () {
				var oModel = this.getView().getModel();
				var iVisibleCount = Number(oModel.getProperty("/visibleCount") || INITIAL_VISIBLE_COUNT);
				oModel.setProperty("/visibleCount", iVisibleCount + INITIAL_VISIBLE_COUNT);
				this._refreshVisibleProducts();
			},

			onShowLess: function () {
				var oModel = this.getView().getModel();
				var iVisibleCount = Number(oModel.getProperty("/visibleCount") || INITIAL_VISIBLE_COUNT);
				oModel.setProperty("/visibleCount", Math.max(INITIAL_VISIBLE_COUNT, iVisibleCount - INITIAL_VISIBLE_COUNT));
				this._refreshVisibleProducts();
			},

			_getSelectedProduct: function () {
				var iId = this._getSelectedId();
				if (iId === null || iId === undefined) {
					return null;
				}
				var aProdutos = this.getView().getModel().getProperty("/produtos") || [];
				var iIdx = this._findProductIndex(aProdutos, iId);
				if (iIdx < 0) {
					return null;
				}
				return aProdutos[iIdx];
			},

			_updateCartSummary: function () {
				var aCartItems = this.getView().getModel().getProperty("/cartItems") || [];
				var iTotal = 0;
				aCartItems.forEach(function (oItem) {
					iTotal += Number(oItem.qty || 0);
				});
				this.getView().getModel().setProperty("/cartTotalCount", iTotal);
			},

			onAddToCart: function () {
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				var oProduto = this._getSelectedProduct();
				if (!oProduto) {
					MessageBox.information(oRB.getText("noSelection"));
					return;
				}

				var oModel = this.getView().getModel();
				var aCartItems = (oModel.getProperty("/cartItems") || []).slice();
				var iIdx = this._findProductIndex(aCartItems, oProduto.id);
				if (iIdx >= 0) {
					aCartItems[iIdx].qty = Number(aCartItems[iIdx].qty || 0) + 1;
				} else {
					aCartItems.push({
						id: oProduto.id,
						nome: oProduto.nome,
						preco: oProduto.preco,
						qty: 1
					});
				}

				oModel.setProperty("/cartItems", aCartItems);
				this._updateCartSummary();
				MessageToast.show(oRB.getText("itemAddedToCart"));
			},

			_createCartDialog: function () {
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				var oCartList = new List({
					noDataText: oRB.getText("emptyCart")
				});

				oCartList.bindItems({
					path: "/cartItems",
					template: new CustomListItem({
						content: [
							new HBox({
								width: "100%",
								alignItems: "Center",
								justifyContent: "SpaceBetween",
								items: [
									new VBox({
										items: [
											new Title({ text: "{nome}", level: "H5" }),
											new Text({
												text: {
													path: "preco",
													formatter: this.formatMoney.bind(this)
												}
											}),
											new Text({ text: "{= 'Qtd: ' + ${qty} }" })
										]
									}),
									new Button({
										icon: "sap-icon://less",
										type: "Reject",
										tooltip: oRB.getText("removeOneFromCart"),
										press: this.onRemoveOneFromCart.bind(this)
									})
								]
							})
						]
					})
				});

				return new Dialog({
					title: oRB.getText("cartDialogTitle"),
					contentWidth: "36rem",
					contentHeight: "24rem",
					draggable: true,
					resizable: true,
					content: [oCartList],
					buttons: [
						new Button({
							text: oRB.getText("removeAllFromCart"),
							type: "Reject",
							press: this.onClearCart.bind(this)
						}),
						new Button({
							text: oRB.getText("checkout"),
							type: "Emphasized",
							press: this.onOpenCheckout.bind(this)
						}),
						new Button({
							text: oRB.getText("close"),
							press: function () {
								this._oCartDialog.close();
							}.bind(this)
						})
					]
				});
			},

			onOpenCart: function () {
				if (!this._oCartDialog) {
					this._oCartDialog = this._createCartDialog();
					this.getView().addDependent(this._oCartDialog);
				}
				this._oCartDialog.open();
			},

			onRemoveOneFromCart: function (oEvent) {
				var oCtx = oEvent.getSource().getBindingContext();
				if (!oCtx) {
					return;
				}
				var iId = oCtx.getProperty("id");
				var oModel = this.getView().getModel();
				var aCartItems = (oModel.getProperty("/cartItems") || []).slice();
				var iIdx = this._findProductIndex(aCartItems, iId);
				if (iIdx < 0) {
					return;
				}

				aCartItems[iIdx].qty = Number(aCartItems[iIdx].qty || 0) - 1;
				if (aCartItems[iIdx].qty <= 0) {
					aCartItems.splice(iIdx, 1);
				}

				oModel.setProperty("/cartItems", aCartItems);
				this._updateCartSummary();
			},

			onClearCart: function () {
				this.getView().getModel().setProperty("/cartItems", []);
				this._updateCartSummary();
			},

			_createCheckoutDialog: function () {
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();

				this._oCheckoutCardNumberInput = new Input({
					placeholder: oRB.getText("cardNumberPlaceholder"),
					type: "Number",
					width: "100%"
				});
				this._oCheckoutCvvInput = new Input({
					placeholder: oRB.getText("cvvPlaceholder"),
					type: "Number",
					width: "100%"
				});
				this._oCheckoutHolderNameInput = new Input({
					placeholder: oRB.getText("holderNamePlaceholder"),
					width: "100%"
				});
				this._oCheckoutCpfInput = new Input({
					placeholder: oRB.getText("cpfPlaceholder"),
					type: "Number",
					width: "100%"
				});

				return new Dialog({
					title: oRB.getText("checkoutDialogTitle"),
					type: "Message",
					contentWidth: "30rem",
					content: new VBox({
						items: [
							new Label({ text: oRB.getText("cardNumberLabel"), labelFor: this._oCheckoutCardNumberInput }),
							this._oCheckoutCardNumberInput,
							new Label({ text: oRB.getText("cvvLabel"), labelFor: this._oCheckoutCvvInput }),
							this._oCheckoutCvvInput,
							new Label({ text: oRB.getText("holderNameLabel"), labelFor: this._oCheckoutHolderNameInput }),
							this._oCheckoutHolderNameInput,
							new Label({ text: oRB.getText("cpfLabel"), labelFor: this._oCheckoutCpfInput }),
							this._oCheckoutCpfInput
						]
					}).addStyleClass("sapUiSmallMargin"),
					beginButton: new Button({
						text: oRB.getText("confirmPurchase"),
						type: "Emphasized",
						press: this.onConfirmCheckout.bind(this)
					}),
					endButton: new Button({
						text: oRB.getText("cancel"),
						press: function () {
							this._oCheckoutDialog.close();
						}.bind(this)
					})
				});
			},

			onOpenCheckout: function () {
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				var aCartItems = this.getView().getModel().getProperty("/cartItems") || [];
				if (!aCartItems.length) {
					MessageBox.information(oRB.getText("emptyCart"));
					return;
				}

				if (!this._oCheckoutDialog) {
					this._oCheckoutDialog = this._createCheckoutDialog();
					this.getView().addDependent(this._oCheckoutDialog);
				}

				this._oCheckoutCardNumberInput.setValue("");
				this._oCheckoutCvvInput.setValue("");
				this._oCheckoutHolderNameInput.setValue("");
				this._oCheckoutCpfInput.setValue("");
				this._oCheckoutDialog.open();
			},

			_validateCheckoutData: function () {
				var sCardNumber = String(this._oCheckoutCardNumberInput.getValue() || "").replace(/\D/g, "");
				var sCvv = String(this._oCheckoutCvvInput.getValue() || "").replace(/\D/g, "");
				var sHolderName = String(this._oCheckoutHolderNameInput.getValue() || "").trim();
				var sCpf = String(this._oCheckoutCpfInput.getValue() || "").replace(/\D/g, "");

				var iLettersCount = (sHolderName.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;

				var bIsValid =
					/^\d{10}$/.test(sCardNumber) &&
					/^\d{3}$/.test(sCvv) &&
					iLettersCount > 10 &&
					/^\d{10}$/.test(sCpf);

				return bIsValid;
			},

			onConfirmCheckout: function () {
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				if (!this._validateCheckoutData()) {
					MessageBox.error(oRB.getText("checkoutError"));
					return;
				}

				MessageBox.success(oRB.getText("checkoutSuccess"));
				this.onClearCart();
				if (this._oCheckoutDialog) {
					this._oCheckoutDialog.close();
				}
				if (this._oCartDialog) {
					this._oCartDialog.close();
				}
			},

			onProductRadioSelect: function (oEvent) {
				var oCtx = oEvent.getSource().getBindingContext();
				if (!oCtx) {
					return;
				}
				this.getView().getModel().setProperty("/selectedId", oCtx.getProperty("id"));
			},

			onProductRowPress: function (oEvent) {
				var oItem = oEvent.getSource();
				var oCtx = oItem.getBindingContext();
				if (!oCtx) {
					return;
				}
				this.getView().getModel().setProperty("/selectedId", oCtx.getProperty("id"));
				this._selectRadioInListItem(oItem);
			},

			_selectRadioInListItem: function (oListItem) {
				var aContent = oListItem.getContent();
				if (!aContent || !aContent.length) {
					return;
				}
				var oHBox = aContent[0];
				var aItems = oHBox.getItems();
				var oRadio = aItems[aItems.length - 1];
				if (oRadio && typeof oRadio.setSelected === "function") {
					oRadio.setSelected(true);
				}
			},

			_getSelectedId: function () {
				return this.getView().getModel().getProperty("/selectedId");
			},

			_findProductIndex: function (aProdutos, iId) {
				for (var i = 0; i < aProdutos.length; i++) {
					if (aProdutos[i].id === iId) {
						return i;
					}
				}
				return -1;
			},

			_nextProductId: function (aProdutos) {
				var iMax = 0;
				aProdutos.forEach(function (p) {
					if (p.id > iMax) {
						iMax = p.id;
					}
				});
				return iMax + 1;
			},

			_requireSelection: function () {
				var iId = this._getSelectedId();
				if (iId === null || iId === undefined) {
					MessageBox.information(this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("noSelection"));
					return null;
				}
				return iId;
			},

			onAddProduct: function () {
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				var oNameInput = new Input({ placeholder: oRB.getText("nameLabel"), width: "100%" });
				var oPriceInput = new Input({
					placeholder: oRB.getText("priceLabel"),
					width: "100%",
					type: "Number"
				});

				var oDialog = new Dialog({
					title: oRB.getText("dialogAddTitle"),
					type: "Message",
					content: new VBox({
						items: [
							new Label({ text: oRB.getText("nameLabel"), labelFor: oNameInput }),
							oNameInput,
							new Label({ text: oRB.getText("priceLabel"), labelFor: oPriceInput }),
							oPriceInput
						]
					}).addStyleClass("sapUiSmallMargin"),
					beginButton: new Button({
						text: oRB.getText("save"),
						type: "Emphasized",
						press: function () {
							var sNome = (oNameInput.getValue() || "").trim();
							var nPreco = parseFloat(String(oPriceInput.getValue()).replace(",", "."));
							if (!sNome) {
								MessageBox.error("Informe o nome do produto.");
								return;
							}
							if (isNaN(nPreco) || nPreco < 0) {
								MessageBox.error("Informe um preço válido.");
								return;
							}
							var oModel = this.getView().getModel();
							var aProdutos = oModel.getProperty("/produtos").slice();
							aProdutos.push({
								id: this._nextProductId(aProdutos),
								nome: sNome,
								preco: nPreco
							});
							this._setProducts(aProdutos);
							this._refreshVisibleProducts();
							oDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: oRB.getText("cancel"),
						press: function () {
							oDialog.close();
						}
					}),
					afterClose: function () {
						oDialog.destroy();
					}
				});
				oDialog.open();
			},

			onRemoveProduct: function () {
				var iId = this._requireSelection();
				if (iId === null) {
					return;
				}
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				MessageBox.confirm(oRB.getText("confirmRemove"), {
					onClose: function (sAction) {
						if (sAction !== MessageBox.Action.OK) {
							return;
						}
						var oModel = this.getView().getModel();
						var aProdutos = oModel.getProperty("/produtos").slice();
						var iIdx = this._findProductIndex(aProdutos, iId);
						if (iIdx < 0) {
							return;
						}
						aProdutos.splice(iIdx, 1);
						this._setProducts(aProdutos);
						oModel.setProperty("/selectedId", null);
						var aCartItems = (oModel.getProperty("/cartItems") || []).slice();
						var iCartIdx = this._findProductIndex(aCartItems, iId);
						if (iCartIdx >= 0) {
							aCartItems.splice(iCartIdx, 1);
							oModel.setProperty("/cartItems", aCartItems);
							this._updateCartSummary();
						}
						this._refreshVisibleProducts();
					}.bind(this)
				});
			},

			onEditProduct: function () {
				var iId = this._requireSelection();
				if (iId === null) {
					return;
				}
				var oModel = this.getView().getModel();
				var aProdutos = oModel.getProperty("/produtos");
				var iIdx = this._findProductIndex(aProdutos, iId);
				if (iIdx < 0) {
					return;
				}
				var oProd = aProdutos[iIdx];
				var oRB = this.getOwnerComponent().getModel("i18n").getResourceBundle();

				var oNameInput = new Input({ value: oProd.nome, width: "100%" });
				var oPriceInput = new Input({
					value: String(oProd.preco),
					width: "100%",
					type: "Number"
				});

				var oDialog = new Dialog({
					title: oRB.getText("dialogEditTitle"),
					type: "Message",
					content: new VBox({
						items: [
							new Label({ text: oRB.getText("nameLabel"), labelFor: oNameInput }),
							oNameInput,
							new Label({ text: oRB.getText("priceLabel"), labelFor: oPriceInput }),
							oPriceInput
						]
					}).addStyleClass("sapUiSmallMargin"),
					beginButton: new Button({
						text: oRB.getText("save"),
						type: "Emphasized",
						press: function () {
							var sNome = (oNameInput.getValue() || "").trim();
							var nPreco = parseFloat(String(oPriceInput.getValue()).replace(",", "."));
							if (!sNome) {
								MessageBox.error("Informe o nome do produto.");
								return;
							}
							if (isNaN(nPreco) || nPreco < 0) {
								MessageBox.error("Informe um preço válido.");
								return;
							}
							var aCopy = oModel.getProperty("/produtos").slice();
							var j = this._findProductIndex(aCopy, iId);
							if (j < 0) {
								oDialog.close();
								return;
							}
							aCopy[j] = { id: iId, nome: sNome, preco: nPreco };
							this._setProducts(aCopy);
							this._refreshVisibleProducts();
							oDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: oRB.getText("cancel"),
						press: function () {
							oDialog.close();
						}
					}),
					afterClose: function () {
						oDialog.destroy();
					}
				});
				oDialog.open();
			},

			onExit: function () {
				if (this._oCartDialog) {
					this._oCartDialog.destroy();
					this._oCartDialog = null;
				}
				if (this._oCheckoutDialog) {
					this._oCheckoutDialog.destroy();
					this._oCheckoutDialog = null;
				}
			}
		});
	}
);
