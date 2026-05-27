sap.ui.define([
    "shopfloor/controller/BaseController",
    "sap/ui/model/odata/v2/ODataModel",
    "sap/ui/model/json/JSONModel",
    "sap/m/Dialog",
    "sap/m/VBox",
    "sap/m/Label",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/Input",
    "sap/m/Button",
    "shopfloor/utils/Constants"
], function (BaseController, ODataModel, JSONModel, Dialog, VBox, Label, Select, Item, Input, Button, Constants) {
    "use strict";

    return BaseController.extend("shopfloor.controller.Dashboard", {

        onInit: function () {
            this.getView().setModel(new JSONModel(this._getShellHeaderData()), "shell");
            this.getRouter().getRoute("dashboard").attachPatternMatched(this._onRouteMatched, this);
        },

        _getShellHeaderData: function () {
            var sUser = sessionStorage.getItem("sapUserId") || "";
            var sPlant = sessionStorage.getItem("sapPlant") || "0001";
            return {
                userName: sUser || "Operator",
                employeeId: sUser ? "Employee ID · " + sUser : "Employee ID",
                plantName: "Plant " + sPlant,
                plantSubtitle: "Live manufacturing node"
            };
        },

        _refreshShellHeader: function () {
            var oModel = this.getView().getModel("shell");
            if (oModel) {
                oModel.setData(this._getShellHeaderData());
            }
        },

        _onRouteMatched: function () {
            if (sessionStorage.getItem("sapAuthenticated") !== "true" || !sessionStorage.getItem("sapUserId")) {
                this.navTo("login", {}, true);
                return;
            }

            this._refreshShellHeader();
        },

        onTilePress: function (oEvent) {
            var sTileId = oEvent.getSource().getId();
            var sRouteName = sTileId.includes("plannedOrders") ? "plannedOrders" : "productionOrders";
            var sPeriod = sTileId.includes("Year") ? "year" : "month";

            this._openPeriodDialog(sRouteName, sPeriod);
        },

        _openPeriodDialog: function (sRouteName, sPeriod) {
            var oYearInput = new Input({
                type: "Number",
                value: String(new Date().getFullYear()),
                placeholder: "YYYY",
                maxLength: 4,
                width: "100%"
            });

            oYearInput.addStyleClass("sfPeriodInput");

            var oMonthSelect = new Select({
                visible: sPeriod === "month",
                width: "100%",
                selectedKey: String(new Date().getMonth() + 1)
            });

            oMonthSelect.addStyleClass("sfPeriodSelect");

            var aMonthNames = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
            ];

            aMonthNames.forEach(function (sMonthName, iIndex) {
                oMonthSelect.addItem(new Item({
                    key: String(iIndex + 1),
                    text: sMonthName
                }));
            });

            var oMonthLabel = new Label({
                text: "Month",
                labelFor: oMonthSelect,
                visible: sPeriod === "month"
            });

            oMonthLabel.addStyleClass("sfPeriodLabel");

            var oYearLabel = new Label({
                text: "Year",
                labelFor: oYearInput
            });

            oYearLabel.addStyleClass("sfPeriodLabel");

            var oDialogContent = new VBox({
                items: [
                    oMonthLabel,
                    oMonthSelect,
                    oYearLabel,
                    oYearInput
                ],
                spacing: "1rem"
            });

            oDialogContent.addStyleClass("sfPeriodDialogContent");

            var oDialog = new Dialog({
                title: sPeriod === "month" ? "Select Month and Year" : "Select Year",
                titleAlignment: "Center",
                contentWidth: "26rem",
                class: "sfPeriodDialog",
                content: [oDialogContent],
                beginButton: new Button({
                    text: "Fetch Data",
                    type: "Emphasized",
                    icon: "sap-icon://search",
                    press: function () {
                        var sYear = oYearInput.getValue();
                        var sPlant = sessionStorage.getItem("sapPlant") || "0001";

                        if (!/^\d{4}$/.test(sYear)) {
                            this.showMessageBox("Please enter a valid 4-digit year", "error");
                            return;
                        }

                        oDialog.close();
                        var oQuery = {
                            period: sPeriod,
                            year: sYear,
                            plant: sPlant
                        };

                        if (sPeriod === "month") {
                            oQuery.month = oMonthSelect.getSelectedKey();
                        } else {
                            oQuery.month = "0";
                        }

                        console.log("Navigating to", sRouteName, oQuery);
                        this.navTo(sRouteName, oQuery);
                    }.bind(this)
                }),
                endButton: new Button({
                    text: "Cancel",
                    type: "Default",
                    press: function () {
                        oDialog.close();
                    }
                }),
                afterClose: function () {
                    oDialog.destroy();
                }
            });

            this.getView().addDependent(oDialog);
            oDialog.open();
        }
    });
});
