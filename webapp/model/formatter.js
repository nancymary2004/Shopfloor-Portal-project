sap.ui.define([
    "shopfloor/utils/Helper"
], function (Helper) {
    "use strict";

    return {
        formatDate: Helper.formatDate,
        formatStatus: Helper.formatStatus,
        formatId: function (sValue) {
            var sId = String(sValue || "");
            return sId.replace(/^0+(?=\d)/, "");
        }
    };
});