sap.ui.define([
    "shopfloor/controller/BaseController",
    "sap/ui/model/odata/v2/ODataModel",
    "shopfloor/utils/Constants"
], function (BaseController, ODataModel, Constants) {
    "use strict";

    return BaseController.extend("shopfloor.controller.Login", {

        onInit: function () {
            if (sessionStorage.getItem("sapAuthenticated") === "true" && sessionStorage.getItem("sapUserId")) {
                this.navTo("dashboard", {}, true);
            }
        },

        onTogglePasswordVisibility: function () {
            var oInput = this.byId("password");
            var oBtn = this.byId("passwordVisibilityBtn");
            if (!oInput || !oBtn) {
                return;
            }
            var bPassword = oInput.getType() === "Password";
            oInput.setType(bPassword ? "Text" : "Password");
            oBtn.setIcon(bPassword ? "sap-icon://hide" : "sap-icon://show");
        },

        onLoginPress: function () {
            var sUserId = this.byId("userId").getValue().trim();
            var sPassword = this.byId("password").getValue();
            var oLoginButton = this.byId("loginButton");

            if (!sUserId || !sPassword) {
                this.showMessageBox("Please enter User ID and Password", "error");
                return;
            }

            oLoginButton.setBusy(true);
            this.clearAuthSession();

            var oLoginModel = new ODataModel("/sap/opu/odata/sap/ZSHOP_LOGIN_NA_SRV/", {
                defaultBindingMode: "TwoWay",
                useBatch: false
            });

            oLoginModel.read("/LOGINSet", {
                urlParameters: {
                    "$filter": "userid eq '" + this._escapeODataString(sUserId) + "' and password eq '" + this._escapeODataString(sPassword) + "'"
                },
                success: function (oData) {
                    var bIsValidLogin = this._isValidLoginResult(oData, sUserId, sPassword);

                    this._finishLoginAttempt(bIsValidLogin, sUserId, oLoginButton, oData);
                }.bind(this),
                error: function (oError) {
                    oLoginButton.setBusy(false);
                    this.clearAuthSession();
                    console.log("Login error:", oError);
                    this.showMessageBox(this._getODataErrorMessage(oError), "error");
                }.bind(this)
            });
        },

        _finishLoginAttempt: function (bIsValidLogin, sUserId, oLoginButton, oData) {
            oLoginButton.setBusy(false);

            if (bIsValidLogin) {
                sessionStorage.setItem("sapAuthenticated", "true");
                sessionStorage.setItem("sapUserId", sUserId);
                sessionStorage.setItem("sapPlant", this._getLoginPlant(oData) || "0001");
                this.navTo("dashboard", {}, true);
            } else {
                this.clearAuthSession();
                this.showMessageBox("Invalid credentials", "error");
            }
        },

        _escapeODataString: function (sValue) {
            return String(sValue).replace(/'/g, "''");
        },

        _isValidLoginResult: function (oData, sUserId, sPassword) {
            var aResults = oData && oData.results ? oData.results : [];

            if (aResults.length === 0) {
                return false;
            }

            return aResults.some(function (oLogin) {
                var sReturnedUserId = this._getProperty(oLogin, ["userid", "Userid", "UserId", "USERID", "USER_ID"]);
                var sReturnedPassword = this._getProperty(oLogin, ["password", "Password", "PASSWORD"]);
                var vValid = this._getProperty(oLogin, ["valid", "Valid", "VALID", "IsValid", "IS_VALID"]);
                var sStatus = this._getProperty(oLogin, ["status", "Status", "STATUS"]);
                var sMessage = this._getProperty(oLogin, ["message", "Message", "MESSAGE"]);
                var bUserMatches = sReturnedUserId === undefined || String(sReturnedUserId || "").trim().toUpperCase() === sUserId.toUpperCase();
                var bPasswordMatches = sReturnedPassword === undefined || String(sReturnedPassword) === "" || String(sReturnedPassword) === sPassword;
                var bStatusAllowsLogin = sStatus === undefined || this._isSuccessStatus(sStatus);
                var bMessageAllowsLogin = sMessage === undefined || this._isSuccessMessage(sMessage);
                var bValidFlagAllowsLogin = vValid === undefined || this._isTruthySapValue(vValid);

                return bUserMatches &&
                    bPasswordMatches &&
                    bStatusAllowsLogin &&
                    bMessageAllowsLogin &&
                    bValidFlagAllowsLogin;
            }.bind(this));
        },

        _getProperty: function (oObject, aNames) {
            var iIndex;

            for (iIndex = 0; iIndex < aNames.length; iIndex += 1) {
                if (Object.prototype.hasOwnProperty.call(oObject, aNames[iIndex])) {
                    return oObject[aNames[iIndex]];
                }
            }

            return undefined;
        },

        _getLoginPlant: function (oData) {
            var aResults = oData && oData.results ? oData.results : [];

            if (!aResults.length) {
                return "";
            }

            return this._getProperty(aResults[0], ["plant", "Plant", "PLANT"]);
        },

        _getODataErrorMessage: function (oError) {
            var sFallback = "Login failed. Check credentials or backend connectivity.";
            var sResponseText = oError && oError.responseText;
            var oResponse;

            if (!sResponseText) {
                return sFallback;
            }

            try {
                oResponse = JSON.parse(sResponseText);
                return (oResponse.error && oResponse.error.message && oResponse.error.message.value) || sFallback;
            } catch (oParseError) {
                return sResponseText.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || sFallback;
            }
        },

        _isSuccessStatus: function (sStatus) {
            return ["SUCCESS", "S", "OK", "VALID", "TRUE", "1"].indexOf(String(sStatus).trim().toUpperCase()) !== -1;
        },

        _isSuccessMessage: function (sMessage) {
            var sNormalizedMessage = String(sMessage).trim().toLowerCase();

            return sNormalizedMessage === "" ||
                sNormalizedMessage.indexOf("success") !== -1 ||
                sNormalizedMessage.indexOf("valid") !== -1 ||
                sNormalizedMessage.indexOf("authorized") !== -1;
        },

        _isTruthySapValue: function (vValue) {
            if (vValue === true) {
                return true;
            }

            return ["true", "x", "1", "yes", "y"].indexOf(String(vValue).trim().toLowerCase()) !== -1;
        }
    });
});
