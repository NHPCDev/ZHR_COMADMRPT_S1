sap.ui.define([
    "com/nhpc/zhrcomadmrpts1/controller/BaseController",
    "sap/m/MessageToast",
    "com/nhpc/zhrcomadmrpts1/util/messenger",
    "sap/ui/core/Fragment",
    "sap/ui/core/ValueState",
    "sap/ui/export/Spreadsheet",
    "com/nhpc/zhrcomadmrpts1/util/formatter",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/json/JSONModel",
    "sap/m/SearchField",
    "sap/ui/export/library",
    "sap/ui/core/BusyIndicator",
    "sap/ui/comp/filterbar/FilterBar",
    "sap/m/Label",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/ui/table/Column",
    "sap/m/Text"
], function (
    BaseController,
    MessageToast,
    messenger,
    Fragment,
    ValueState,
    Spreadsheet,
    formatter,
    Filter,
    FilterOperator,
    JSONModel,
    SearchField,
    exportLibrary,
    BusyIndicator,
    FilterBar,
    Label,
    MColumn,
    ColumnListItem,
    UIColumn,
    Text

) {
    "use strict";

    const EdmType = exportLibrary.EdmType;

    return BaseController.extend(
        "com.nhpc.zhrcomadmrpts1.controller.Dashboard",
        {
            formatter: formatter,
            onInit: function () {
                this.getRouter()
                    .getRoute("RouteDashboard")
                    .attachPatternMatched(
                        this._onRoutePatternMatched,
                        this
                    );


            },

            _onRoutePatternMatched: function () {
                var oviewModel = this.getModel("viewModel");
                oviewModel.setProperty("/maxDate", new Date());
                this.getModel().refresh();
                this.oPlantModel = new JSONModel(sap.ui.require.toUrl("com/nhpc/zhrcomadmrpts1/model") + "/plantVH.json");
                this.oDivisionModel = new JSONModel(sap.ui.require.toUrl("com/nhpc/zhrcomadmrpts1/model") + "/divisionVH.json");
                //Start of Change: 22.12.2026: DEL_T_VIMANE : Add default filters
                this._setDefaultYearAndFilter();
                //End of Change: 22.12.2026: DEL_T_VIMANE : Add default filters
            },

            onAfterRendering: function () {
                this.getView()
                    .addStyleClass("sapUiSizeCompact");
            },

            onManageTaskTableUpdateFinish: function (oEvent) {
                var oResourceBundle = this.getResourceBundle(),
                    iCount = oEvent.getParameter("total");
                var sTitle = oResourceBundle.getText("dashboardTitle") + " (" + iCount + ")";
                //Start of Change: 30.11.2026: DEL_T_VIMANE : Checkboxes for Dashboard table
                var oTable = oEvent.getSource();
                var aItems = oTable.getItems();
                aItems.forEach(function (oItem) {
                    var oContext = oItem.getBindingContext();
                    var sReportId = oContext.getProperty("ReportId");

                    var oCheckbox = oItem.getMultiSelectControl();

                    if (oCheckbox) {
                        oCheckbox.setEnabled(sReportId === "");
                    }
                });
                //End of Change: 30.11.2026: DEL_T_VIMANE : Checkboxes for Dashboard table
                this.byId("idDashboardTitle").setText(sTitle);
            },

            onDashboardFilterSearch: function () {
                var oTable = this.byId("idCompAdmRptDashboardTable"),
                    oFilterData = this._getTableFilters();
                
                //Start of Change: 08.12.2026: DEL_T_VIMANE : Mandatory Filters
                if(!oFilterData){
                    return;
                }
                //End of Change: 08.12.2026: DEL_T_VIMANE : Mandatory Filters

                if (oFilterData.aFilters[0].aFilters.length) {
                    oTable.getBinding("items").filter(oFilterData.aFilters);
                } else {
                    oTable.getBinding("items").filter([]);
                }

            },
            _getTableFilters: function () {
                //Start of Change: 08.12.2026: DEL_T_VIMANE : Mandatory Filters
                var oViewModel = this.getModel("viewModel"),
                    oResourceBundle = this.getResourceBundle(),
                    oFilterData = oViewModel.getProperty("/filterData"),
                    filterFlag = true,
                    aSearchFilter = [];

                if(!oFilterData.Year){
                    oViewModel.setProperty("/valueState/Year", ValueState.Error);
                    oViewModel.setProperty("/valueStateText/Year", oResourceBundle.getText("mandtYear"));
                    filterFlag = false;
                }
                if(!oFilterData.Quarter){
                    oViewModel.setProperty("/valueState/Quarter", ValueState.Error);
                    oViewModel.setProperty("/valueStateText/Quarter", oResourceBundle.getText("mandtQuarter"));
                    filterFlag = false;
                }
                if(!filterFlag){
                    messenger.error(oResourceBundle.getText("mandatoryFilters"));
                    return;
                }
                //End of Change: 08.12.2026: DEL_T_VIMANE : Mandatory Filters

                // Financial Year
                if (oFilterData.Year) {
                    aSearchFilter.push(this.createFilter("Fyear", "EQ", oFilterData.Year));
                };
                // Quarter
                if (oFilterData.Quarter && oFilterData.Quarter !== "ALL") {
                    aSearchFilter.push(this.createFilter("Period", "EQ", oFilterData.Quarter));
                };
                // Location
                if (oFilterData.Location) {
                    aSearchFilter.push(this.createFilter("Type", "EQ", oFilterData.Location));
                }
                // Division
                if (oFilterData.Division && oFilterData.Division !== "ALL") {
                    aSearchFilter.push(this.createFilter("Text", "EQ", oFilterData.Division));
                }

                // Plant
                if (oFilterData.Plant && oFilterData.Plant !== "ALL") {
                    aSearchFilter.push(this.createFilter("Text", "EQ", oFilterData.Plant));
                }

                return {
                    aFilters: [
                        new Filter({
                            filters: aSearchFilter,
                            and: true
                        })
                    ]
                };
            },
            onFilterClear: function () {

                var oViewModel = this.getModel("viewModel");

                // Reset filter values
                oViewModel.setProperty("/filterData", {

                    Year: "",
                    Quarter: "",
                    Location: "",
                    Division: "",

                });

                // Clear table filters
                var oTable = this.byId("idCompAdmRptDashboardTable");
                oTable.getBinding("items").filter([]);
            },
            handleOnItemPress: function (oEvent) {
                var oItem = oEvent.getSource();
                var oContext = oItem.getBindingContext();
                var sReportId = oContext.getProperty("ReportId");
                if (!sReportId) {
                    messenger.error(this.getResourceBundle().getText("noReportIdError"));
                    return;
                }

                this.getRouter().navTo("RouteDetail", {
                    reportId: sReportId
                });
            },
            onTypeChange: function (oEvent) {
                var oResourceBundle = this.getResourceBundle();
                var oViewModel = this.getModel("viewModel");
                var oSelectedItem = oEvent.getParameter("selectedItem");
                var sKey = oEvent.getParameter("selectedItem").getKey();

                if (!sKey) {
                    return;
                }
                oViewModel.setProperty("/filterData/Location", sKey);
                oViewModel.setProperty("/filterData/Division", "");
                oViewModel.setProperty("/filterData/Plant", "");

                // // change label dynamically
                // if (sKey === "Project") {
                //     oViewModel.setProperty("/divisionPlaceholder", oResourceBundle.getText("plantFilterPlaceholder"));
                // }else {
                //     oViewModel.setProperty("/divisionPlaceholder", oResourceBundle.getText("divisionFilterPlaceholder"));
                // }
                // oViewModel.setProperty("/filterFieldVisible", true);

                // this.onLoadDivisionVH(sKey);
            },
            // onLoadDivisionVH: function (sKey) {
            //     var oViewModel = this.getModel("viewModel");
            //     var oModel = this.getModel();

            //     var aFilter = [this.createFilter("Type", "EQ", sKey)];
            //     oModel.read("/DivisionVHSet", {
            //         filters: aFilter,
            //         success: function (oData) {
            //             oViewModel.setProperty("/plantDivisionValues", oData.results);
            //         }.bind(this)
            //     });
            // },
            onExport: function () {
                var oModel = this.getView().getModel();
                var oTable = this.byId("idCompAdmRptDashboardTable");
                var oRowBinding = oTable.getBinding("items");

                // var aExportData = aContexts.map(function (oContext) {

                //     var oItem = oContext.getObject();
                //     //Start of Change: 03.12.2026: DEL_T_VIMANE : Added Location ID in header
                //     return {
                //         Location: oItem.LocationId,
                //         LocationDesc: oItem.LocationDesc,
                //         DivisionId: oItem.DivisionId,
                //         DivisionDesc: oItem.DivisionDesc,
                //         Year: oItem.Fyear,
                //         Period: oItem.Period,
                //         //End of Change: 03.12.2026: DEL_T_VIMANE : Added Location ID in header
                //         Compliance: oItem.Compliance,
                //         Accept: oItem.Accept,
                //         Review: oItem.Review,
                //         Reject: oItem.Reject,
                //     };

                // }.bind(this));

                var sFileName = this.getResourceBundle().getText("excelTitle") + ".xlsx";

                var oSettings = {
                    workbook: {
                        columns: this.createColumnConfig()
                    },
                    dataSource: oRowBinding,
                    fileName: sFileName
                };

                var oSheet = new Spreadsheet(oSettings);

                oSheet.build().finally(function () {
                    oSheet.destroy();
                });
            },
            createColumnConfig: function () {

                var oResourceBundle = this.getResourceBundle();

                return [
                //Start of Change: 03.12.2026: DEL_T_VIMANE : Added Fields in Export report
                    {
                        label: oResourceBundle.getText("excelLocationIdHeader"),
                        property: "Location"
                    },
                    {
                        label: oResourceBundle.getText("excelLocationHeader"),
                        property: "LocationDesc"
                    },
                    {
                        label: oResourceBundle.getText("excelDivisionIdHeader"),
                        property: "Division"
                    },
                    {
                        label: oResourceBundle.getText("excelDivisionHeader"),
                        property: "DivisionDesc"
                    },
                    {
                        label: oResourceBundle.getText("excelYear"),
                        property: "Fyear"
                    },
                    {
                        label: oResourceBundle.getText("excelPeriod"),
                        property: "Period"
                    },
                    //End of Change: 03.12.2026: DEL_T_VIMANE : Added Fields in Export report
                    {
                        label: oResourceBundle.getText("excelComplianceHeader"),
                        property: "Compliance"
                    },
                    {
                        label: oResourceBundle.getText("excelAcceptHeader"),
                        property: "Accept"
                    },
                    {
                        label: oResourceBundle.getText("excelReviewHeader"),
                        property: "Review"
                    },
                    {
                        label: oResourceBundle.getText("excelRejectHeader"),
                        property: "Reject"
                    }

                ];

            },

            fnGetValueHelpDetails: function (sValueHelp) {

                switch (sValueHelp) {

                    case "Division":
                        return {
                            title: "Division",
                            bindingpath: "/DivisionVHSet",
                            model: this.oDivisionModel,
                            key: "Key",
                            description: "Text",
                            maxLength: 8,
                            ValueHelpFragmentPath: "com.nhpc.zhrcomadmrpts1.fragments.ValueHelpDialog",
                            filters: [
                                new Filter("Type", FilterOperator.EQ, "Corporate")
                            ]
                        };

                    case "Plant":
                        return {
                            title: "Plant",
                            bindingpath: "/DivisionVHSet",
                            model: this.oPlantModel,
                            key: "Key",
                            description: "Text",
                            maxLength: 8,
                            ValueHelpFragmentPath: "com.nhpc.zhrcomadmrpts1.fragments.ValueHelpDialog",
                            filters: [
                                new Filter("Type", FilterOperator.EQ, "Project")
                            ]
                        };
                }

            },
            _configureProperties: function (oValueHelp, sValueHelp) {

                var oConfig = this.fnGetValueHelpDetails(sValueHelp);

                oValueHelp.sValueHelpName = sValueHelp;

                oValueHelp.setTitle(oConfig.title);

                oValueHelp.setKey(oConfig.key);

                oValueHelp.setDescriptionKey(oConfig.description);

                oValueHelp.setSupportMultiselect(false);

                oValueHelp.setSupportRanges(false);

            },
            onValueHelpRequest: function (oEvent) {

                var oSource = oEvent.getSource();

                this._currSource = oSource;

                var sValueHelpName = oSource.data("valuehelp");
                //Start of Change: 03.12.2026: DEL_T_VIMANE : Fetch Divison or based on Location selection
                this.sValueHelpName = sValueHelpName;
                var sType = this.getModel("viewModel").getProperty("/filterData/Location");

                var oValueHelp = this.fnGetValueHelpDetails(sValueHelpName);
                let aFilters = [];
                if (sType && (sValueHelpName === "Division" || sValueHelpName === "Plant")) {
                    aFilters = [
                        new Filter("Type", FilterOperator.EQ, sType)
                    ];
                }
                //End of Change: 03.12.2026: DEL_T_VIMANE : Fetch Divison or based on Location selection

                var aCols = oValueHelp.model.getData().cols;

                this._oBasicSearchField = new SearchField();

                Fragment.load({
                    id: this.getView().getId(),
                    name: oValueHelp.ValueHelpFragmentPath,
                    controller: this
                }).then(function (oDialog) {

                    this._oValueHelpDialog = oDialog;

                    this.getView().addDependent(this._oValueHelpDialog);

                    // this._configureEmployeeVH(this._oValueHelpDialog);

                    var oFilterBar = this._oValueHelpDialog.getFilterBar();

                    oFilterBar.setFilterBarExpanded(false);
                    oFilterBar.setBasicSearch(this._oBasicSearchField);

                    this._oBasicSearchField.attachSearch(function () {
                        this.onFilterBarSearch();
                    }.bind(this));

                    this._oBasicSearchField.setMaxLength(oValueHelp.maxLength);

                    this._oValueHelpDialog.getTableAsync().then(function (oTable) {

                        oTable.setModel(this.getModel());

                        if (oTable.bindRows) {

                            oTable.bindAggregation("rows", {
                                path: oValueHelp.bindingpath,
                                events: {
                                    dataReceived: function () {
                                        this._oValueHelpDialog.update();
                                    }.bind(this)
                                },
                                filters: aFilters
                            });

                            aCols.forEach(function (oCol) {

                                var oColumn = new UIColumn({
                                    label: new Label({
                                        text: oCol.label
                                    }),
                                    template: new Text({
                                        text: "{" + oCol.template + "}"
                                    })
                                });

                                oTable.addColumn(oColumn);
                            });
                        }

                        if (oTable.bindItems) {

                            oTable.bindAggregation("items", {
                                path: oValueHelp.bindingpath,
                                template: new ColumnListItem({
                                    cells: aCols.map(function (oCol) {
                                        return new Label({
                                            text: "{" + oCol.template + "}"
                                        });
                                    })
                                }),
                                events: {
                                    dataReceived: function () {
                                        this._oValueHelpDialog.update();
                                    }.bind(this)
                                }
                            });

                            oTable.getBinding("items").filter(aFilters);

                            aCols.forEach(function (oCol) {

                                oTable.addColumn(
                                    new MColumn({
                                        header: new Label({
                                            text: oCol.label
                                        })
                                    })
                                );
                            });
                        }

                        this._oValueHelpDialog.update();

                    }.bind(this));

                    this._oValueHelpDialog.open();

                }.bind(this));
            }, 
            onFilterBarSearch: function () {

                var sValueHelpName = this._oValueHelpDialog.sValueHelpName;

                var sSearchValue = this._oBasicSearchField.getValue();

                this._performVHSearch(sSearchValue, sValueHelpName);

            },
            // _performVHSearch: function (sValue, sValueHelpName) {

            //     var aFilters = [];


            //     if (sValueHelpName === "Division") {
            //         aFilters.push(
            //             new Filter("Type", FilterOperator.EQ, "Corporate")
            //         );
            //     }

            //     if (sValueHelpName === "Plant") {
            //         aFilters.push(
            //             new Filter("Type", FilterOperator.EQ, "Project")
            //         );
            //     }

            //     // Search by Key
            //     if (sValue) {

            //         aFilters.push(
            //             new Filter(
            //                 "Key",
            //                 FilterOperator.Contains,
            //                 sValue
            //             )
            //         );

            //     }

            //     this._filterTable(
            //         new Filter({
            //             filters: aFilters,
            //             and: true
            //         })
            //     );

            // },
            _performVHSearch: function (sValue) {

                var oFilter = null;

                if (sValue) {
                    oFilter = new Filter(
                        "Key",
                        FilterOperator.Contains,
                        sValue
                    );
                }

                this._filterTable(oFilter);

            },
            _filterTable: function (oFilter) {

                var oDialog = this._oValueHelpDialog;

                oDialog.getTableAsync().then(function (oTable) {

                    if (oTable.bindRows) {

                        oTable.getBinding("rows").filter(oFilter);

                    }

                    if (oTable.bindItems) {

                        oTable.getBinding("items").filter(oFilter);

                    }

                    oDialog.update();

                });

            },
            onValueHelpOkPress: function (oEvent) {

                var aTokens = oEvent.getParameter("tokens");

                if (!aTokens || aTokens.length === 0) {
                    this._oValueHelpDialog.close();
                    return;
                }

                var oObject = aTokens[0].getCustomData()[0].getValue();

                var oViewModel = this.getModel("viewModel");

                switch (this.sValueHelpName) {

                    case "Division":
                        oViewModel.setProperty("/filterData/Division", oObject.Key);
                        break;

                    case "Plant":
                        oViewModel.setProperty("/filterData/Plant", oObject.Key);
                        break;
                }

                this._oValueHelpDialog.close();

            },
            onValueHelpCancelPress: function () {

                this._oValueHelpDialog.close();

            },
            onValueHelpAfterClose: function () {

                this._oValueHelpDialog.destroy();
                this._oValueHelpDialog = null;

            },
            onValueHelpChange: function (oEvent) {

                var oInput = oEvent.getSource();
                var sValue = oEvent.getParameter("value");
                var oViewModel = this.getModel("viewModel");

                if (!sValue) {
                    oViewModel.setProperty("/filterData/Division", "");
                    oViewModel.setProperty("/filterData/Plant", "");
                    return;
                }

                var sValueHelpName = oInput.data("valuehelp");

                var aFilters = [];

                if (sValueHelpName === "Division") {
                    aFilters.push(new Filter("Type", FilterOperator.EQ, "Corporate"));
                } else {
                    aFilters.push(new Filter("Type", FilterOperator.EQ, "Project"));
                }

                aFilters.push(new Filter("Key", FilterOperator.EQ, sValue));

                this.getModel().read("/DivisionVHSet", {

                    filters: aFilters,

                    success: function (oData) {

                        if (oData.results.length) {

                            oInput.setValue(oData.results[0].Key);


                        } else {

                            oInput.setValue("");

                        }

                    },

                    error: function () {

                        oInput.setValueState("Error");

                    }

                });

            },
            //Start of Change: 30.11.2026: DEL_T_VIMANE : Send SMS and Emails
            onSendSmsEmailPress: function () {

                var oTable = this.byId("idCompAdmRptDashboardTable");
                var aSelectedItems = oTable.getSelectedItems();
                var oResourceBundle = this.getResourceBundle();

                if (aSelectedItems.length === 0) {
                    messenger.error(
                        oResourceBundle.getText("selectAtleastOneRecord")
                    );
                    return;
                }

                BusyIndicator.show();

                var oModel = this.getModel();

                var oPayload = {
                    ReportId: "",
                    DivisionId: "",
                    LocationId: "",
                    Header_SendEmail: []
                };

                aSelectedItems.forEach(function (oItem) {

                    var oData = oItem.getBindingContext().getObject();

                    oPayload.Header_SendEmail.push({
                        Rep_Id: oData.Rep_Id,
                        Division_Id: oData.Division,
                        Division_Desc: oData.DivisionDesc,
                        Location: oData.Location,
                        Location_Desc: oData.LocationDesc,
                        Quarter: oData.Period,
                        Year: oData.Fyear
                    });

                });

                oModel.create("/HeaderSet", oPayload, {

                    success: function (oData) {

                        BusyIndicator.hide();

                        var sMessage = "";

                        if (oData.Header_SendEmail &&
                            oData.Header_SendEmail.results &&
                            oData.Header_SendEmail.results.length > 0) {
                            var errFlag = false;
                            oData.Header_SendEmail.results.forEach(function (oEmailResult) {
                                //Start of Change: 22.12.2026: DEL_T_VIMANE : Changes Send Email success / error msg
                                // sMessage +=
                                //     oEmailResult.Message + " for " +
                                //     oEmailResult.Location_Desc + " / " +
                                //     oEmailResult.Division_Desc +
                                //     "\n";
                                // if(oEmailResult.Message_Code === "E"){
                                //     errFlag = true;
                                // }
                                var sText = "";
                                sMessage +=
                                    oEmailResult.Message + " for " +
                                    oEmailResult.Location_Desc +
                                    (oEmailResult.Division_Desc?.trim()
                                        ? " / " + oEmailResult.Division_Desc
                                        : "") +
                                    "\n";

                                if (oEmailResult.Message_Code === "E") {
                                    errFlag = true;
                                }
                            });

                        } else {

                            sMessage = this.getResourceBundle()
                                .getText("emailSentSuccessfully");
                        }
                        if(errFlag){
                            messenger.error(sMessage);
                        } else{
                            messenger.success(sMessage);
                        }

                        oTable.removeSelections(true);

                    }.bind(this),

                    error: function (oError) {

                        BusyIndicator.hide();

                        if (oError.statusCode === "500") {

                            var xmlDoc = new DOMParser().parseFromString(
                                oError.responseText,
                                "application/xml"
                            );

                            messenger.error(
                                xmlDoc.getElementsByTagName("message")[0].textContent
                            );

                        } else {

                            messenger.error(
                                JSON.parse(oError.responseText)
                                    .error.message.value
                            );
                        }

                    }.bind(this)

                });

            },

            onTableSelectionChange: function (oEvent) {

                if (oEvent.getParameter("selectAll")) {

                    var oTable = oEvent.getSource();

                    oTable.getItems().forEach(function (oItem) {

                        var oData = oItem.getBindingContext().getObject();

                        // If ReportId exists, deselect it
                        if (oData.ReportId) {
                            oItem.setSelected(false);
                        }
                    });
                }
            },
            //End of Change: 30.11.2026: DEL_T_VIMANE : Send SMS and Emails
            //Start of Change: 03.12.2026: DEL_T_VIMANE : Mandatory Year filter
            onDateChange: function (oEvent) {
                var oResourceBundle = this.getResourceBundle(),
                    oSrc = oEvent.getSource(),
                    bValidDate = oEvent.getParameter("valid");

                if (bValidDate) {
                    oSrc.setValueState("None");
                    oSrc.setValueStateText(null);
                } else {
                    oSrc.setValue(null);
                    oSrc.setValueState("Error");
                    oSrc.setValueStateText(oResourceBundle.getText("invalidDateErrorMsg"));
                    messenger.error(oResourceBundle.getText("invalidDateErrorMsg"));
                }
            },
            //End of Change: 03.12.2026: DEL_T_VIMANE : Mandatory Year filter
            //Start of Change: 08.12.2026: DEL_T_VIMANE : Show Financial Year based on Year selection
            onYearDateChange: function(oEvent){
                this.onDateChange(oEvent);
                var oViewModel = this.getView().getModel("viewModel");
                var oDate = oEvent.getSource().getDateValue();

                if (!oDate) {
                    oViewModel.setProperty("/filterData/FinancialYear", "");
                    return;
                }

                var iYear = oDate.getFullYear();
                var sFinancialYear = iYear + "-" + (iYear + 1);

                oViewModel.setProperty(
                    "/filterData/FinancialYear",
                    sFinancialYear
                );
            },
            //End of Change: 08.12.2026: DEL_T_VIMANE : Show Financial Year based on Year selection
            //Start of Change: 22.12.2026: DEL_T_VIMANE : Display current year records by default UAT Observation
            _setDefaultYearAndFilter: function () {
                var oViewModel = this.getModel("viewModel"),
                    oTable = this.byId("idCompAdmRptDashboardTable"),
                    oCurrentDate = new Date(),
                    iCurrentYear = oCurrentDate.getFullYear(),
                    iCurrentMonth = oCurrentDate.getMonth() + 1,
                    iFinancialYear = iCurrentMonth >= 4 ? iCurrentYear : iCurrentYear - 1,
                    sFinancialYear = iFinancialYear + "-" + (iFinancialYear + 1),
                    sQuarter = "";

                // Calculate Current Financial Quarter
                if (iCurrentMonth >= 4 && iCurrentMonth <= 6) {
                    sQuarter = "Q1";
                } else if (iCurrentMonth >= 7 && iCurrentMonth <= 9) {
                    sQuarter = "Q2";
                } else if (iCurrentMonth >= 10 && iCurrentMonth <= 12) {
                    sQuarter = "Q3";
                } else {
                    sQuarter = "Q4";
                }

                // Set Current Financial Year
                oViewModel.setProperty("/filterData/Year", String(iFinancialYear));

                // Set Financial Year
                oViewModel.setProperty("/filterData/FinancialYear", sFinancialYear);

                // Set Current Quarter
                oViewModel.setProperty("/filterData/Quarter", sQuarter);

                // Get Filters
                var oFilterData = this._getTableFilters();

                // Apply Filters to Table
                if (oFilterData && oFilterData.aFilters) {
                    var oBinding = oTable.getBinding("items");

                    if (oBinding) {
                        if (oFilterData.aFilters[0].aFilters.length) {
                            oBinding.filter(oFilterData.aFilters);
                        } else {
                            oBinding.filter([]);
                        }
                    }
                }
            },
            //End of Change: 22.12.2026: DEL_T_VIMANE : Display current year records by default UAT Observation
        });
});