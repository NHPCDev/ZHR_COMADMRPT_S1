sap.ui.define([
    "sap/ui/core/UIComponent",
    "com/nhpc/zhrcomadmrpts1/model/models",
    "com/nhpc/zhrcomadmrpts1/util/messenger",
], (UIComponent, models, messenger) => {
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
        }
    });
});