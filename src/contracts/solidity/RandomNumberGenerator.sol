// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import { VRFConsumerBaseV2Plus } from "@chainlink/contracts/src/v0.8/vrf/dev/VRFConsumerBaseV2Plus.sol";
import { IVRFCoordinatorV2Plus } from "@chainlink/contracts/src/v0.8/vrf/dev/interfaces/IVRFCoordinatorV2Plus.sol";
import { VRFV2PlusClient } from "@chainlink/contracts/src/v0.8/vrf/dev/libraries/VRFV2PlusClient.sol";
import "../interfaces/IRandomNumberGenerator.sol";
import "../interfaces/INexusLottery.sol";

/**
 * @title RandomNumberGenerator (Chainlink VRF v2 compatible)
 * @dev Migrated from VRF v1 to VRF v2 (compatible con VRF v2.5 infra). Usa suscripción, keyHash y callbackGasLimit.
 */
contract RandomNumberGenerator is VRFConsumerBaseV2Plus, IRandomNumberGenerator {
    using SafeERC20 for IERC20;

    // Chainlink VRF v2.5
    IVRFCoordinatorV2Plus public COORDINATOR;
    bytes32 public keyHash;
    uint256 public subscriptionId;
    uint16 public requestConfirmations = 3;
    uint32 public callbackGasLimit = 500000;
    uint32 public numWords = 1;

    // App state
    address public nexusLottery;
    uint256 public latestRequestId;
    uint32 public randomResult;
    uint256 public latestLotteryId;

    /**
     * @notice Constructor
     * @param _vrfCoordinator Dirección del VRF Coordinator v2
     */
    constructor(address _vrfCoordinator) VRFConsumerBaseV2Plus(_vrfCoordinator) {
        COORDINATOR = IVRFCoordinatorV2Plus(_vrfCoordinator);
    }

    /**
     * @notice Solicita aleatoriedad (semilla ignorada en VRF v2)
     */
    function getRandomNumber(uint256 /* _seed */) external override {
        require(msg.sender == nexusLottery, "Only NexusLottery");
        require(keyHash != bytes32(0), "Missing keyHash");
        require(subscriptionId != 0, "Missing subscriptionId");

        bytes memory extraArgs = VRFV2PlusClient._argsToBytes(
            VRFV2PlusClient.ExtraArgsV1({ nativePayment: false })
        );
        latestRequestId = COORDINATOR.requestRandomWords(
            VRFV2PlusClient.RandomWordsRequest({
                keyHash: keyHash,
                subId: subscriptionId,
                requestConfirmations: requestConfirmations,
                callbackGasLimit: callbackGasLimit,
                numWords: numWords,
                extraArgs: extraArgs
            })
        );
    }

    /**
     * @notice Configura el subscriptionId de VRF v2
     */
    function setSubscriptionId(uint256 _subscriptionId) external onlyOwner {
        subscriptionId = _subscriptionId;
    }

    /**
     * @notice Change the keyHash
     * @param _keyHash: new keyHash
     */
    function setKeyHash(bytes32 _keyHash) external onlyOwner { keyHash = _keyHash; }

    /**
     * @notice Configura el gas límite del callback
     */
    function setCallbackGasLimit(uint32 _limit) external onlyOwner { callbackGasLimit = _limit; }

    /**
     * @notice Configura confirmaciones requeridas
     */
    function setRequestConfirmations(uint16 _conf) external onlyOwner { requestConfirmations = _conf; }

    // Nota: Para actualizar el coordinator, usa la función pública
    // "setCoordinator" ya provista por VRFConsumerBaseV2Plus (onlyOwner).

    /**
     * @notice Set the address for the NexusLottery
     * @param _nexusLottery: address of the Nexus lottery
     */
    function setLotteryAddress(address _nexusLottery) external onlyOwner {
        nexusLottery = _nexusLottery;
    }

    /**
     * @notice It allows the admin to withdraw tokens sent to the contract
     * @param _tokenAddress: the address of the token to withdraw
     * @param _tokenAmount: the number of token amount to withdraw
     * @dev Only callable by owner.
     */
    function withdrawTokens(address _tokenAddress, uint256 _tokenAmount) external onlyOwner {
        IERC20(_tokenAddress).safeTransfer(address(msg.sender), _tokenAmount);
    }

    /**
     * @notice View latestLotteryId
     */
    function viewLatestLotteryId() external view override returns (uint256) {
        return latestLotteryId;
    }

    /**
     * @notice View random result
     */
    function viewRandomResult() external view override returns (uint32) {
        return randomResult;
    }

    /**
     * @notice Callback de VRF v2
     */
    function fulfillRandomWords(uint256 requestId, uint256[] calldata randomWords) internal override {
        require(latestRequestId == requestId, "Wrong requestId");
        uint256 randomness = randomWords[0];
        randomResult = uint32(1000000 + (randomness % 1000000));
        latestLotteryId = INexusLottery(nexusLottery).viewCurrentLotteryId();
    }
}