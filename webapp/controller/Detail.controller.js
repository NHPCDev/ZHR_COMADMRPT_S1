sap.ui.define([
    "com/nhpc/zhrcomadmrpts1/controller/BaseController",
    "com/nhpc/zhrcomadmrpts1/util/messenger",
    "com/nhpc/zhrcomadmrpts1/util/formatter",
    "sap/ui/core/BusyIndicator",
    "sap/ui/core/ValueState",
    "sap/ui/core/Fragment",
    "sap/ui/model/Sorter",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"

], function (BaseController, messenger, formatter, BusyIndicator, ValueState, Fragment, Sorter, Filter, FilterOperator) {
    "use strict";

    return BaseController.extend("com.nhpc.zhrcomadmrpts1.controller.Detail", {

        formatter: formatter,
        onInit: function () {

            this.getRouter().getRoute("RouteDetail").attachPatternMatched(this._onRoutePatternMatched, this);
        },
        onAfterRendering: function () {
            this.getView().addStyleClass("sapUiSizeCompact");

        },
        _onRoutePatternMatched: function (oEvent) {
            this.getModel().refresh();

            var sReportId = oEvent.getParameter("arguments").reportId;

            this.getModel("viewModel").setProperty("/mode", "Display");
            this._loadData(sReportId);
            this._sortComplainceDetailTable()
        },

        _loadData: function (sRecordId) {

            var oViewModel = this.getModel("viewModel");
            var oModel = this.getModel();
            var oResourceBundle = this.getResourceBundle();

            oModel.read("/HeaderSet", {

                filters: [
                    new Filter(
                        "ReportId",
                        FilterOperator.EQ,
                        sRecordId
                    )
                ],

                urlParameters: {
                    "$expand": "Header_Item,Header_Remarks,Header_Employee"
                },

                success: function (oData) {

                    if (!oData.results || oData.results.length === 0) {
                        messenger.toast(oResourceBundle.getText("noDataMsg"));
                        return;
                    }

                    // Header Data
                    var oHeader = oData.results[0];
                    console.log("Header:", oHeader);

                    oViewModel.setProperty("/Header", oHeader);

                    // Employee Details
                    var aEmployees = oHeader.Header_Employee?.results || [];

                    if (aEmployees.length > 0) {

                        var oEmployee = aEmployees[0];

                        oViewModel.setProperty("/EmployeeDetails", {
                            Pernr: oEmployee.Pernr,
                            Ename: oEmployee.Ename,
                            Plans: oEmployee.Plans,
                            PositionText: oEmployee.PositionText,
                            Department: oEmployee.Department,
                            Location: oEmployee.Location,
                            Category: oEmployee.Category,
                        });

                    } else {

                        oViewModel.setProperty("/EmployeeDetails", {});

                    }

                    // Remarks History
                    var aRemarks = oHeader.Header_Remarks?.results || [];

                    var aRemarkHistory = aRemarks.map(function (oRemark) {
                        return {
                            ActionStage: oRemark.ActionStage,
                            ActionName: oRemark.ActionName,
                            ActionDate: oRemark.ActionDate,
                            ActionTime: oRemark.ActionTime,
                            Remarks: oRemark.Remarks,
                            Approver: oRemark.ActionName,
                        };
                    });

                    oViewModel.setProperty(
                        "/remarkHistory",
                        aRemarkHistory
                    );

                    // Editable only for Draft/Saved
                    var bEditable =
                        oHeader.Status === "D" ||
                        oHeader.Status === "S";

                    oViewModel.setProperty(
                        "/editable",
                        bEditable
                    );

                    // Item Data
                    var aItems =
                        oHeader.Header_Item &&
                            oHeader.Header_Item.results
                            ? oHeader.Header_Item.results
                            : [];


                    // Format data for table
                    var aFormatted = aItems.map(function (item) {

                        return {
                            Counter: item.SrNo,
                            ApplLawNo: item.ApplLawNo,
                            NameOfAct: item.Description || '',
                            ComplianceStatus: item.Compliance || "",
                            Remarks: item.Remarks || "",
                            RemarksRequired: false,
                            RemarksEditable:
                                item.Compliance !== "NA",

                            RemarksState: "None",
                            RemarksStateText: ""
                        };

                    });

                    oViewModel.setProperty("/complianceDetails", aFormatted);

                }.bind(this),

                error: function (oError) {

                    BusyIndicator.hide();
                    if (oError.statusCode == "500") {
                        let xmlDoc = new DOMParser().parseFromString(oError.responseText, "application/xml");
                        messenger.error(xmlDoc.getElementsByTagName("message")[0].textContent);
                    } else {
                        messenger.error(JSON.parse(oError.responseText).error.message.value);
                    }

                }

            });

        },
        _sortComplainceDetailTable() {
            var oSorter = new Sorter("Counter", false, false, function (a, b) {
                return parseFloat(a) - parseFloat(b);
            });

            this.byId("idComplianceDetailsTables").getBinding("items").sort(oSorter);
        },
        onManageCompTableUpdateFinish(oEvent) {
            var oResourceBundle = this.getResourceBundle(),
                iCount = oEvent.getParameter("total");
            var sTitle = oResourceBundle.getText("ManageCompTableTitle") + " (" + iCount + ")";
            this.byId("idCompTableTitles").setText(sTitle);
        },

    });
});