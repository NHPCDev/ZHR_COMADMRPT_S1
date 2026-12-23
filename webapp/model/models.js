sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/Device"
],
    function (JSONModel, Device) {
        "use strict";

        return {
            /**
             * Provides runtime information for the device the UI5 app is running on as a JSONModel.
             * @returns {sap.ui.model.json.JSONModel} The device model.
             */
            createDeviceModel: function () {
                var oModel = new JSONModel(Device);
                oModel.setDefaultBindingMode("OneWay");
                return oModel;
            },
            createViewModel: function () {

                var oData = {
                    "filterData": {
                        "Year": "",
                        "Quarter": "",
                        "Location": "",
                        "Division": "",
                        "Plant": "",
                        "FinancialYear": ""
                    },
                    "noteText": "",
                    "showNote": false,
                    "valueState": {
                        "Year": "None",
                        "Quarter": "None"
                    },
                    "valueStateText": {
                        "Year": "",
                        "Quarter": ""
                    },
                    "divisionPlaceholder":"",
                    "filterFieldVisible": false,
                    "plantDivisionValues": [],
                    "mode": "",
                    "editable": false

                }
                var oModel = new JSONModel(oData);
                return oModel;
            },
        };

    });