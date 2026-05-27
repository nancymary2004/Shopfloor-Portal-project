sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/routing/History",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, History, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("shopfloor.controller.BaseController", {

        getRouter: function () {
            return this.getOwnerComponent().getRouter();
        },

        getModel: function (sName) {
            return this.getOwnerComponent().getModel(sName);
        },

        setModel: function (oModel, sName) {
            return this.getOwnerComponent().setModel(oModel, sName);
        },

        getResourceBundle: function () {
            return this.getOwnerComponent().getModel("i18n").getResourceBundle();
        },

        navTo: function (sName, oParameters, bReplace) {
            this.getRouter().navTo(sName, oParameters, bReplace);
        },

        clearAuthSession: function () {
            sessionStorage.removeItem("sapAuthenticated");
            sessionStorage.removeItem("sapUserId");
            sessionStorage.removeItem("sapPlant");
            localStorage.removeItem("sapAuthenticated");
            localStorage.removeItem("sapUserId");
            localStorage.removeItem("sapPassword");
        },

        onLogoutPress: function () {
            this.clearAuthSession();
            this.navTo("login", {}, true);
        },

        onNavBack: function () {
            var sPreviousHash = History.getInstance().getPreviousHash();

            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getRouter().navTo("login", {}, true);
            }
        },

        showMessageToast: function (sMessage) {
            MessageToast.show(sMessage);
        },

        showMessageBox: function (sMessage, sType) {
            MessageBox[sType || "information"](sMessage);
        }
    });
});