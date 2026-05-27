sap.ui.define([
    "shopfloor/controller/BaseController",
    "sap/ui/model/odata/v2/ODataModel",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "shopfloor/utils/Constants",
    "shopfloor/utils/Helper",
    "shopfloor/model/formatter"
], function (BaseController, ODataModel, JSONModel, Filter, FilterOperator, Sorter, Constants, Helper, formatter) {
    "use strict";

    return BaseController.extend("shopfloor.controller.ProductionOrders", {

        formatter: formatter,
        _sEntitySet: "OrdersSet",
        _sOrderType: "PRODUCTION",

        onInit: function () {
            this._oOrdersModel = null;
            this._oRowsModel = new JSONModel({rows: []});
            this.getView().setModel(this._oRowsModel);
            this._oTable = this.byId("ordersTable");
            this._oTable.setVisibleRowCountMode("Fixed");
            this._oTable.bindRows({ path: "/rows" });
            this._aBackendRows = [];
            this._oPeriodQuery = {};
            this._sSearchQuery = "";
            this.getRouter().getRoute("productionOrders").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            var oArguments = oEvent.getParameter("arguments") || {};
            var oQuery = {
                period: oArguments.period,
                year: oArguments.year,
                plant: oArguments.plant,
                month: oArguments.month === "0" ? undefined : oArguments.month
            };
            console.log("ProductionOrders route arguments:", oArguments, "resolved query:", oQuery);

            if (!oQuery.period || !oQuery.year || !oQuery.plant) {
                this.navTo("dashboard", {}, true);
                return;
            }

            if (sessionStorage.getItem("sapAuthenticated") !== "true" || !sessionStorage.getItem("sapUserId")) {
                this.navTo("login", {}, true);
                return;
            }

            this._oPeriodQuery = oQuery;
            this._sSearchQuery = "";
            this._readRows();
            this._updatePageTitle(oQuery);
        },

        _normalizeMonth: function (sMonth) {
            return String(parseInt(sMonth, 10)).padStart(2, "0");
        },

        _readRows: function () {
            this._oTable.setBusy(true);
            this._getOrdersModel().read("/" + this._sEntitySet, {
                urlParameters: {
                    "$filter": this._buildBackendFilter()
                },
                success: function (oData) {
                    this._aBackendRows = oData && oData.results ? oData.results : [];
                    console.log("Production orders loaded:", this._aBackendRows);
                    this._applyClientFilters();
                    this._oTable.setBusy(false);
                }.bind(this),
                error: function (oError) {
                    this._aBackendRows = [];
                    this._oRowsModel.setProperty("/rows", []);
                    this._oTable.setBusy(false);
                    console.log("Orders load error:", oError);
                    this.showMessageBox("Could not fetch orders from SAP.", "error");
                }.bind(this)
            });
        },

        _getOrdersModel: function () {
            if (!this._oOrdersModel) {
                this._oOrdersModel = new ODataModel("/sap/opu/odata/sap/ZSHOP_ORDER_NA_SRV/", {
                    defaultBindingMode: "TwoWay",
                    useBatch: false
                });
            }
            return this._oOrdersModel;
        },

        _buildBackendFilter: function () {
            var oQuery = this._oPeriodQuery || {};
            var aParts = [
                "ordertype eq '" + this._escapeODataString(this._sOrderType) + "'",
                "plant eq '" + this._escapeODataString(oQuery.plant) + "'"
            ];

            if (oQuery.period === "month") {
                aParts.push("month eq '" + this._escapeODataString(this._normalizeMonth(oQuery.month)) + "'");
            }

            aParts.push("year eq '" + this._escapeODataString(oQuery.year) + "'");

            var sFilter = aParts.join(" and ");
            console.log("ProductionOrders filter:", sFilter);
            return sFilter;
        },

        _getLastDayOfMonth: function (sYear, sMonth) {
            var iYear = parseInt(sYear, 10);
            var iMonth = parseInt(sMonth, 10);
            var oDate = new Date(iYear, iMonth, 0); // Last day of previous month is last day of target month
            return sYear + sMonth + String(oDate.getDate()).padStart(2, "0");
        },

        _escapeODataString: function (sValue) {
            return String(sValue || "").replace(/'/g, "''");
        },

        _applyClientFilters: function () {
            var sSearch = (this._sSearchQuery || "").toLowerCase();
            var aRows = this._aBackendRows.filter(function (oRow) {
                var bSearchMatches = !sSearch || String(oRow.ordernumber || "").toLowerCase().indexOf(sSearch) !== -1;

                return bSearchMatches;
            });

            this._oRowsModel.setProperty("/rows", aRows);
            this._oTable.setVisibleRowCount(aRows.length);
        },

        _updatePageTitle: function (oQuery) {
            var aMonthNames = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
            ];
            var sPeriodText = oQuery.period === "month" ? aMonthNames[parseInt(oQuery.month, 10) - 1] + " " + oQuery.year : oQuery.year;

            this.byId("ordersPage").setTitle("Production Orders - " + sPeriodText);
        },

        onSearch: function (oEvent) {
            this._sSearchQuery = oEvent.getParameter("query");
            this._applyClientFilters();
        },

        onFilterPress: function () {
            if (!this._oFilterDialog) {
                this._oFilterDialog = sap.ui.xmlfragment("shopfloor.fragment.FilterDialog", this);
                this.getView().addDependent(this._oFilterDialog);
            }
            this._oFilterDialog.open();
        },

        onFilterApply: function () {
            var sPlant = sap.ui.getCore().byId("plantFilter").getValue();
            var sMaterial = sap.ui.getCore().byId("materialFilter").getValue();
            var sStatus = sap.ui.getCore().byId("statusFilter").getSelectedKey();
            var aFilters = [];

            if (sPlant) {
                aFilters.push(new Filter("plant", FilterOperator.EQ, sPlant));
            }
            if (sMaterial) {
                aFilters.push(new Filter("material", FilterOperator.EQ, sMaterial));
            }
            if (sStatus) {
                aFilters.push(new Filter("status", FilterOperator.EQ, sStatus));
            }

            this._oTable.getBinding("rows").filter(aFilters);
            this._oFilterDialog.close();
        },

        onFilterCancel: function () {
            this._oFilterDialog.close();
        },

        onSortPress: function () {
            var oBinding = this._oTable.getBinding("rows");
            var bDescending = oBinding && oBinding.aSorters.length > 0 && !oBinding.aSorters[0].bDescending;

            if (oBinding) {
                oBinding.sort(new Sorter("ordernumber", bDescending));
            }
        }
    });
});
