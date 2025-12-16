"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const environment_1 = require("../src/config/environment");
const contractHelpers_1 = require("../src/utils/contractHelpers");
(async () => {
    console.log('contracts', environment_1.config.contracts);
    const id = await (0, contractHelpers_1.getCurrentLotteryId)();
    console.log('lottery id', id);
})();
