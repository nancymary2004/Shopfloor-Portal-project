sap.ui.define([
    "sap/ui/core/format/DateFormat",
    "sap/m/MessageToast"
], function (DateFormat, MessageToast) {
    "use strict";

    return {
        formatDate: function (date) {
            if (!date) {
                return "";
            }

            var oDate;
            if (date instanceof Date) {
                oDate = date;
            } else if (typeof date === "string") {
                var sValue = date.trim();

                if (/^\d{8}$/.test(sValue)) {
                    oDate = new Date(
                        parseInt(sValue.slice(0, 4), 10),
                        parseInt(sValue.slice(4, 6), 10) - 1,
                        parseInt(sValue.slice(6, 8), 10)
                    );
                } else if (/^\d+$/.test(sValue)) {
                    var iMillis = parseInt(sValue, 10);
                    oDate = new Date(iMillis);
                } else {
                    var iParsed = Date.parse(sValue);
                    if (!isNaN(iParsed)) {
                        oDate = new Date(iParsed);
                    }
                }
            } else if (typeof date === "number") {
                oDate = new Date(date);
            }

            if (!(oDate instanceof Date) || isNaN(oDate.getTime())) {
                return String(date);
            }

            var oDateFormat = DateFormat.getDateInstance({pattern: "dd-MM-yyyy"});
            return oDateFormat.format(oDate);
        },

        formatStatus: function (status) {
            switch (status) {
                case "1": return "Active";
                case "2": return "Completed";
                case "3": return "Cancelled";
                default: return status;
            }
        },

        exportToExcel: function (table, fileName) {
            try {
                var aColumns = table.getColumns();
                var aRows = table.getBinding("rows").getContexts().map(function (oContext) {
                    return oContext.getObject();
                });

                if (aRows.length === 0) {
                    MessageToast.show("No data to export");
                    return;
                }

                // Build CSV header
                var aCsvHeaders = aColumns.map(function (oColumn) {
                    var oLabel = oColumn.getLabel();
                    return oLabel ? oLabel.getText() : "Column";
                });

                // Build CSV rows
                var aCsvRows = aRows.map(function (oRow) {
                    return aCsvHeaders.map(function (sHeader, iIndex) {
                        var oColumn = aColumns[iIndex];
                        var sFieldName = oColumn.getSortProperty();
                        var vValue = oRow[sFieldName];
                        
                        // Handle special formatting
                        if (vValue && typeof vValue === "string" && /^\d{8}$/.test(vValue)) {
                            vValue = this.formatDate(vValue);
                        } else if (sFieldName === "status") {
                            vValue = this.formatStatus(vValue);
                        }
                        
                        // Escape CSV values
                        var sValue = String(vValue || "").replace(/"/g, '""');
                        return '"' + sValue + '"';
                    }.bind(this));
                }.bind(this));

                // Combine header and rows
                var aCsv = [aCsvHeaders.map(function (s) { return '"' + s + '"'; }).join(",")].concat(
                    aCsvRows.map(function (aRow) { return aRow.join(","); })
                );

                var sCsv = aCsv.join("\n");

                // Create blob and download as CSV
                var oBlob = new Blob(["\uFEFF" + sCsv], {type: "text/csv;charset=utf-8;"});
                var sLink = document.createElement("a");
                var sUrl = URL.createObjectURL(oBlob);

                sLink.setAttribute("href", sUrl);
                sLink.setAttribute("download", fileName ? fileName.replace(".xlsx", ".csv") : "export.csv");
                sLink.style.visibility = "hidden";
                document.body.appendChild(sLink);
                sLink.click();
                document.body.removeChild(sLink);

                MessageToast.show("Data exported successfully");
            } catch (oError) {
                MessageToast.show("Export failed: " + (oError.message || "Unknown error"));
                console.error("Export error:", oError);
            }
        }
    };
});
