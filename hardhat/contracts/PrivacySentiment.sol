// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint16, euint32, ebool, externalEuint16 } from "@fhevm/solidity/lib/FHE.sol";
import { SepoliaConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract PrivacySentiment is SepoliaConfig {
    uint256 public constant D = 4;

    // We store weights as unsigned and represent signed weights by splitting into positive/negative parts.
    // score = sum(wPos[i] * x[i]) - sum(wNeg[i] * x[i]) + bias
    uint16[D] public wPos = [uint16(12), uint16(0), uint16(8), uint16(0)];
    uint16[D] public wNeg = [uint16(0), uint16(5), uint16(0), uint16(2)];
    uint16 public bias = 3;

    // Threshold for positive label (in same scaled integer domain as score)
    uint32 public threshold = 0;

    mapping(address => ebool) private userLabel;
    mapping(address => euint32) private userScore;

    function setThreshold(uint32 newThreshold) external {
        threshold = newThreshold;
    }

    function predict(
        externalEuint16 f0,
        externalEuint16 f1,
        externalEuint16 f2,
        externalEuint16 f3,
        bytes calldata inputProof
    ) external {
        euint16 x0 = FHE.fromExternal(f0, inputProof);
        euint16 x1 = FHE.fromExternal(f1, inputProof);
        euint16 x2 = FHE.fromExternal(f2, inputProof);
        euint16 x3 = FHE.fromExternal(f3, inputProof);

        euint32 pos = FHE.asEuint32(0);
        euint32 neg = FHE.asEuint32(0);

        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x0), wPos[0]));
        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x1), wPos[1]));
        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x2), wPos[2]));
        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x3), wPos[3]));

        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x0), wNeg[0]));
        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x1), wNeg[1]));
        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x2), wNeg[2]));
        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x3), wNeg[3]));

        euint32 score = FHE.add(FHE.sub(pos, neg), bias);
        ebool label = FHE.gt(score, threshold);

        // Store
        userScore[msg.sender] = score;
        userLabel[msg.sender] = label;

        // ACL for user decryption requires authorizing BOTH user and contract.
        FHE.allowThis(score);
        FHE.allowThis(label);
        FHE.allow(score, msg.sender);
        FHE.allow(label, msg.sender);
    }

    // Local demo helper: accepts plaintext features and encrypts them on-chain.
    // This is NOT suitable for production privacy, but lets us run the full encrypted computation locally
    // when no relayer/gateway is available.
    function predictLocal(uint16 f0, uint16 f1, uint16 f2, uint16 f3) external {
        euint16 x0 = FHE.asEuint16(f0);
        euint16 x1 = FHE.asEuint16(f1);
        euint16 x2 = FHE.asEuint16(f2);
        euint16 x3 = FHE.asEuint16(f3);

        euint32 pos = FHE.asEuint32(0);
        euint32 neg = FHE.asEuint32(0);

        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x0), wPos[0]));
        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x1), wPos[1]));
        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x2), wPos[2]));
        pos = FHE.add(pos, FHE.mul(FHE.asEuint32(x3), wPos[3]));

        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x0), wNeg[0]));
        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x1), wNeg[1]));
        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x2), wNeg[2]));
        neg = FHE.add(neg, FHE.mul(FHE.asEuint32(x3), wNeg[3]));

        euint32 score = FHE.add(FHE.sub(pos, neg), bias);
        ebool label = FHE.gt(score, threshold);

        userScore[msg.sender] = score;
        userLabel[msg.sender] = label;

        FHE.allowThis(score);
        FHE.allowThis(label);
        FHE.allow(score, msg.sender);
        FHE.allow(label, msg.sender);
    }

    function getMyEncryptedScore() external returns (euint32) {
        euint32 score = userScore[msg.sender];
        // Allow the caller to use this ciphertext for the current tx (e.g., to forward to a decryption flow)
        FHE.allowTransient(score, msg.sender);
        return score;
    }

    function getMyEncryptedLabel() external returns (ebool) {
        ebool label = userLabel[msg.sender];
        FHE.allowTransient(label, msg.sender);
        return label;
    }
}
