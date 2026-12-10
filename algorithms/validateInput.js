
function validateInput(campaigns, budget) {

    // Check whether campaigns is an array
    if (!Array.isArray(campaigns)) {
        throw new Error("Campaigns must be an array");
    }

    // Check whether budget is a non-negative integer
    if (!Number.isSafeInteger(budget) || budget < 0) {
        throw new Error("Budget must be a non-negative integer");
    }

    const ids = new Set();

    // Validate every campaign
    for (const campaign of campaigns) {

        if (!campaign.id) {
            throw new Error("Every campaign must have an ID");
        }

        if (ids.has(campaign.id)) {
            throw new Error("Campaign IDs must be unique");
        }

        ids.add(campaign.id);

        if (!Number.isSafeInteger(campaign.cost) || campaign.cost <= 0) {
            throw new Error("Campaign cost must be a positive integer");
        }

        if (!Number.isSafeInteger(campaign.revenue) || campaign.revenue < 0) {
            throw new Error("Revenue must be a non-negative integer");
        }
    }

    return true;
}

module.exports = validateInput;
