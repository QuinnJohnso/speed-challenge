// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, ebool, eaddress, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title SpeedChallenge - FHEVM-encrypted reaction time game (single-contract)
/// @notice Stores reaction times encrypted end-to-end; follows Zama template style (fromExternal, allow/allowThis)
contract SpeedChallenge is ZamaEthereumConfig {
    /// @dev Per-player encrypted best reaction time (lower is better). 0 means unset.
    mapping(address => euint32) private _playerRecord;
    mapping(address => bool) private _hasRecord;

    /// @dev Global best (lowest) encrypted reaction time and its owner.
    euint32 private _worldRecordTime; // 0 if none
    eaddress private _worldRecordHolder; // address(0) if none
    bool private _hasWorldRecord;

    /// @dev Leaderboard Top-K (times are encrypted; do not grant user decrypt by default)
    uint256 public constant LEADERBOARD_SIZE = 10;
    euint32[LEADERBOARD_SIZE] private _leaderboardTimes;
    eaddress[LEADERBOARD_SIZE] private _leaderboardHolders;
    uint256 public leaderboardSize;

    /// @notice Submit a new reaction time in encrypted form.
    /// @param inputEuint32 Encrypted time handle (milliseconds)
    /// @param inputProof Input proof from frontend encryption
    function recordSpeedTime(externalEuint32 inputEuint32, bytes calldata inputProof) external {
        // Convert external relayed input to euint32
        euint32 timeMs = FHE.fromExternal(inputEuint32, inputProof);
        
        // Compute user best with plaintext gating for first write
        if (_hasRecord[msg.sender] == false) {
            _playerRecord[msg.sender] = timeMs;
            _hasRecord[msg.sender] = true;
        } else {
            euint32 prev = _playerRecord[msg.sender];
            // min(prev, timeMs) = select(prev > timeMs, timeMs, prev)
            ebool newIsBetter = FHE.gt(prev, timeMs);
            _playerRecord[msg.sender] = FHE.select(newIsBetter, timeMs, prev);
        }

        FHE.allowThis(_playerRecord[msg.sender]);
        FHE.allow(_playerRecord[msg.sender], msg.sender);

        // Update leaderboard (encrypted insertion sort with carry via FHE.select)
        _updateLeaderboard(msg.sender, _playerRecord[msg.sender]);

        // Mirror global best from leaderboard index 0
        _worldRecordTime = _leaderboardTimes[0];
        _worldRecordHolder = _leaderboardHolders[0];
        _hasWorldRecord = (leaderboardSize > 0);

        FHE.allowThis(_worldRecordTime);
        FHE.allowThis(_worldRecordHolder);
    }

    /// @notice Get caller's encrypted best reaction time
    function getMyRecord() external view returns (euint32) {
        return _playerRecord[msg.sender];
    }

    /// @notice Get any user's encrypted best reaction time
    function getRecordOf(address player) external view returns (euint32) {
        return _playerRecord[player];
    }

    /// @notice Get global encrypted best time
    function getWorldRecordTime() external view returns (euint32) {
        return _worldRecordTime;
    }

    /// @notice Get global encrypted best owner (as eaddress)
    function getWorldRecordHolder() external view returns (eaddress) {
        return _worldRecordHolder;
    }

    /// @notice Get leaderboard entry at index
    function getLeaderboardTime(uint256 index) external view returns (euint32) {
        require(index < leaderboardSize && index < LEADERBOARD_SIZE, "index out of range");
        return _leaderboardTimes[index];
    }

    function getLeaderboardHolder(uint256 index) external view returns (eaddress) {
        require(index < leaderboardSize && index < LEADERBOARD_SIZE, "index out of range");
        return _leaderboardHolders[index];
    }

    /// @dev Insert candidate (owner,time) into encrypted Top-K using carry and FHE.select
    function _updateLeaderboard(address owner, euint32 candidate) internal {
        euint32 carryTime = candidate;
        eaddress carryOwner = FHE.asEaddress(owner);

        uint256 limit = leaderboardSize < LEADERBOARD_SIZE ? leaderboardSize : LEADERBOARD_SIZE;
        for (uint256 i = 0; i < limit; ++i) {
            // If existing time > carryTime, then place carry in slot i and carry the previous slot value
            ebool better = FHE.gt(_leaderboardTimes[i], carryTime);

            euint32 newSlotTime = FHE.select(better, carryTime, _leaderboardTimes[i]);
            eaddress newSlotOwner = FHE.select(better, carryOwner, _leaderboardHolders[i]);

            euint32 nextCarryTime = FHE.select(better, _leaderboardTimes[i], carryTime);
            eaddress nextCarryOwner = FHE.select(better, _leaderboardHolders[i], carryOwner);

            _leaderboardTimes[i] = newSlotTime;
            _leaderboardHolders[i] = newSlotOwner;

            // Keep decrypt permission to this contract for future computations
            FHE.allowThis(_leaderboardTimes[i]);
            FHE.allowThis(_leaderboardHolders[i]);

            carryTime = nextCarryTime;
            carryOwner = nextCarryOwner;
        }

        // Append carry if we still have capacity
        if (leaderboardSize < LEADERBOARD_SIZE) {
            _leaderboardTimes[leaderboardSize] = carryTime;
            _leaderboardHolders[leaderboardSize] = carryOwner;
            FHE.allowThis(_leaderboardTimes[leaderboardSize]);
            FHE.allowThis(_leaderboardHolders[leaderboardSize]);
            leaderboardSize += 1;
        }
    }
}

