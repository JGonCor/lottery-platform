// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import { VRFV2PlusClient } from "@chainlink/contracts/src/v0.8/vrf/dev/libraries/VRFV2PlusClient.sol";

interface IVRFConsumerBaseV2Plus {
    function rawFulfillRandomWords(uint256 requestId, uint256[] memory randomWords) external;
}

/**
 * @dev Minimal mock compatible with IVRFCoordinatorV2Plus.requestRandomWords(req)
 * used by RandomNumberGenerator.sol (VRF v2.5 / V2Plus).
 */
contract MockVRFCoordinator {
    uint256 public currentRequestId;
    mapping(uint256 => address) public consumers;

    function requestRandomWords(
        VRFV2PlusClient.RandomWordsRequest calldata /* req */
    ) external returns (uint256) {
        currentRequestId++;
        consumers[currentRequestId] = msg.sender;
        return currentRequestId;
    }

    function fulfillRandomWords(uint256 requestId, uint256[] memory randomWords) external {
        address consumer = consumers[requestId];
        require(consumer != address(0), "Invalid Request");
        IVRFConsumerBaseV2Plus(consumer).rawFulfillRandomWords(requestId, randomWords);
    }
}
