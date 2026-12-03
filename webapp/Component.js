sap.ui.define([
    "sap/ui/core/UIComponent",
    "com/nhpc/zhrcomadmrpts1/model/models",
    "com/nhpc/zhrcomadmrpts1/util/messenger",
    "sap/m/MessageBox"
], (UIComponent, models, messenger, MessageBox) => {
    "use strict";

    return UIComponent.extend("com.nhpc.zhrcomadmrpts1.Component", {
        metadata: {
            manifestFirst : true,
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // enable routing
            this.getRouter().initialize();
            this.setModel(models.createViewModel(),"viewModel");
            messenger.init(this);
            //Start of Change: 25.11.2026: DEL_T_VIMANE : Role based Authorization check for logged in User
            this._checkEligibility();
            //End of Change: 25.11.2026: DEL_T_VIMANE : Role based Authorization check for logged in User
        },
        //Start of Change: 25.11.2026: DEL_T_VIMANE : Role based Authorization check for logged in User
        
        _checkEligibility: function () {
            var oModel = this.getModel();
            var that = this;
            oModel.read("/AuthorizationSet", {
                success: function (oResp) {
                    if (oResp.results.length > 0 && oResp.results[0].Action_id === "X") {
                        this.getRouter().initialize();
                    } else {
                        this.getRouter().navTo("RouteErrorPage", {}, true);
                    }
                }.bind(this),
                error: function (oError) {
                    // MessageBox.error(JSON.parse(oError.responseText).error.message.value);
                    // this.getRouter().navTo("RouteErrorPage", {}, true);
                }.bind(this)
            });
        }
        //End of Change: 25.11.2026: DEL_T_VIMANE : Role based Authorization check for logged in User
    });
});