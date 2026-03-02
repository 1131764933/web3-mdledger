// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract MDLedgerV2 is Ownable {
    struct Record {
        string description;
        int256 meritValue;
        int256 demeritValue;
        uint256 timestamp;
    }

    struct Summary {
        int256 totalMerits;
        int256 totalDemerits;
        uint256 recordCount;
    }

    mapping(address => Record[]) private dailyRecords;
    mapping(address => Summary) private summaries;
    mapping(address => string) private lastRecordDate;

    event RecordCreated(address indexed user, string description, int256 merit, int256 demerit, uint256 timestamp);

    constructor(address initialOwner) Ownable(initialOwner) {}

    function recordBehavior(string memory description, int256 meritValue, int256 demeritValue) external {
        require(bytes(description).length > 0, "Description cannot be empty");
        require(meritValue >= 0 || demeritValue >= 0, "At least one value must be positive");

        Record memory newRecord = Record({
            description: description,
            meritValue: meritValue,
            demeritValue: demeritValue,
            timestamp: block.timestamp
        });

        dailyRecords[msg.sender].push(newRecord);

        Summary storage summary = summaries[msg.sender];
        summary.totalMerits += meritValue;
        summary.totalDemerits += demeritValue;
        summary.recordCount += 1;

        emit RecordCreated(msg.sender, description, meritValue, demeritValue, block.timestamp);
    }

    function getSummary(address user) external view returns (Summary memory) {
        return summaries[user];
    }

    function getRecords(address user) external view returns (Record[] memory) {
        return dailyRecords[user];
    }
}
