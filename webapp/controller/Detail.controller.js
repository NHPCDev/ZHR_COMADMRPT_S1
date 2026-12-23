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

                    //Start of Change: 23.12.2026: DEL_T_VIMANE : Show note
                    if(oHeader.Note){
                        oViewModel.setProperty("/noteText", oHeader.Note);
                        oViewModel.setProperty("/showNote", true);
                    }
                    //End of Change: 23.12.2026: DEL_T_VIMANE : Show note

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
                            //Start of Change: 03.12.2026: DEL_T_VIMANE : Add Location Code
                            LocationId: oHeader.LocationId,
                            //End of Change: 03.12.2026: DEL_T_VIMANE : Add Location Code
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
                            //Start of Change: 22.12.2026: DEL_T_VIMANE : Hide input for header fields
                            HeaderFlag: item.HeaderFlag,
                            //End of Change: 22.12.2026: DEL_T_VIMANE : Hide input for header fields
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

        //Start of Change: 26.11.2026: DEL_T_VIMANE : Add buttons for Accept, Review and Reject Actions
        onActionBtnPress: function (oEvent) {

            var sBtnId = oEvent.getSource().getId();

            if (sBtnId.indexOf("idAcceptBtn") > -1) {
                this.sAction = "P";
            }

            if (sBtnId.indexOf("idReviewBtn") > -1) {
                this.sAction = "V";
            }

            if (sBtnId.indexOf("idRejectBtn") > -1) {
                this.sAction = "R";
            }
            var oView = this.getView();

            if (!this.oDecisionDialog) {
                this.oDecisionDialog = Fragment.load({
                    id: oView.getId(),
                    name: "com.nhpc.zhrcomadmrpts1.fragments.DecisionDialog",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this.oDecisionDialog.then(function (oDialog) {
                oDialog.open();
            });
        },
        onDecisionDialogAfterOpen() {
            var oResourceBundle = this.getResourceBundle();
            var sActionText = "",
                sFlag = "";

            switch (this.sAction) {
                case "P":
                    sActionText = "Accept";
                    sFlag = "P";
                    break;
                case "V":
                    sActionText = "Review";
                    sFlag = "V";
                    break;
                case "R":
                    sActionText = "Reject";
                    sFlag = "R"
                    break;
                default:
                    sActionText = "";
            }
            this.byId("idActionText").setText(oResourceBundle.getText("actionSelectedText", [sActionText]));
            this.byId("idComments").setValue("");
            this.sActionFlag = sFlag;
            var bRemarksMandatory = this.sAction === "V" || this.sAction === "R";

            this.byId("idDecisionLabel").setRequired(bRemarksMandatory);
            this.byId("idSubmitDecisionBtn").setEnabled(!bRemarksMandatory);

        },
        onCommentLiveChange(oEvent) {
            if (oEvent.getParameter("value")) {
                this.byId("idSubmitDecisionBtn").setEnabled(true);
            } else {
                this.byId("idSubmitDecisionBtn").setEnabled(false);
            }
        },
        handleActionPerfomedCancel: function () {
            this.byId("idDecisionDialog").close();
        },

        handleActionPerfomedConfirm: function () {

            this.byId("idDecisionDialog").close();

            BusyIndicator.show();

            var oModel = this.getModel();
            var oViewModel = this.getModel("viewModel");
            var oResourceBundle = this.getResourceBundle();

            var sReportId = oViewModel.getProperty("/Header/ReportId");
            var sNotificationId = oViewModel.getProperty("/Header/NotificationId");


            var oPayload = {
                "ReportId": sReportId,
                "Status": this.sAction,
                "Remarks": this.byId("idComments").getValue(),
                "ActionFlag": this.sAction,
                "Header_Item": []

            };

            oModel.create("/HeaderSet", oPayload, {

                success: function (oData) {

                    BusyIndicator.hide();

                    var sActionText = this._getActionText(this.sAction);
                    var oNotifyPayload = {};
                    // Send notification only for Submit
                    if (this.sAction === "N" || this.sAction === "A" ) {

                        var aApproverMail = oData.ApproverMail ? oData.ApproverMail.split(",") : [];
                        console.log("Approver Emails:", aApproverMail);

                        this.sRequestNumber = sReportId;
                        this.NotificationID = sNotificationId;
                        this.ApproverID = aApproverMail;
                        this.RequesterName = sap.ushell.Container.getUser().getFullName();
                        // oNotifyPayload = this.createNotificationPayload(this.NotificationID, this.ApproverID, this.sRequestNumber, this.RequesterName)
                        // this.sendNotification(oNotifyPayload);

                    }
                    //Start of Change: 08.12.2026: DEL_T_VIMANE : Don't send notification for Authorize
                    if(sNotificationId){
                        this.dismissNotification(sNotificationId, oNotifyPayload);
                    }
                    //Start of Change: 08.12.2026: DEL_T_VIMANE : Don't send notification for Authorize
                    messenger.success(
                        oResourceBundle.getText("complianceReportMsg") + ' ' + sActionText + ' ' + oResourceBundle.getText("complianceReportMsgSucss") + ' ' + sReportId,
                        function () {
                            this.onNavBack();
                        }.bind(this)
                    );

                }.bind(this),

                error: function (oError) {

                    BusyIndicator.hide();
                    if (oError.statusCode == "500") {
                        let xmlDoc = new DOMParser().parseFromString(oError.responseText, "application/xml");
                        messenger.error(xmlDoc.getElementsByTagName("message")[0].textContent);
                    } else {
                        messenger.error(JSON.parse(oError.responseText).error.message.value);
                    }

                }.bind(this)

            });
        },
        _getActionText: function (sAction) {

            switch (sAction) {

                case "N":
                    return "Recommended";

                case "A":
                    return "Approved";

                case "Z":
                    return "Authorized";

                case "R":
                    return "Rejected";

                case "T":
                    return "Returned";

                case "P":
                    return "Accepted";

                case "V":
                    return "Reviewed";

                default:
                    return "";
            }
        }
        //End of Change: 26.11.2026: DEL_T_VIMANE : Add buttons for Accept, Review and Reject Actions
    });
});