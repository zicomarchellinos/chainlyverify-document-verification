// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title DocumentRegistry (sample — not deployed by ChainlyVerify by default)
/// @notice Stores only SHA-256 document hashes + minimal metadata on-chain.
///         Document contents never go on-chain. ChainlyVerify ships with a
///         local SIMULATION of Sepolia anchoring; deploy this contract to
///         Ethereum Sepolia and wire the backend to it to go live (see README).
contract DocumentRegistry {
    struct Record {
        bytes32 documentHash;
        string verificationCode;
        string category;
        address registrar;
        uint256 registeredAt;
        bool revoked;
    }

    mapping(bytes32 => Record) private byHash;
    mapping(string => bytes32) private hashByCode;
    uint256 public totalDocuments;

    event DocumentRegistered(
        bytes32 indexed documentHash,
        string verificationCode,
        string category,
        address indexed registrar,
        uint256 registeredAt
    );
    event DocumentRevoked(bytes32 indexed documentHash, string verificationCode);

    error AlreadyRegistered(bytes32 documentHash);
    error NotFound(bytes32 documentHash);
    error NotRegistrar(address caller);
    error AlreadyRevoked(bytes32 documentHash);

    /// @notice Register a document hash. Reverts if the hash already exists.
    function register(
        bytes32 documentHash,
        string calldata verificationCode,
        string calldata category
    ) external {
        if (byHash[documentHash].registeredAt != 0) revert AlreadyRegistered(documentHash);
        byHash[documentHash] = Record({
            documentHash: documentHash,
            verificationCode: verificationCode,
            category: category,
            registrar: msg.sender,
            registeredAt: block.timestamp,
            revoked: false
        });
        hashByCode[verificationCode] = documentHash;
        totalDocuments += 1;
        emit DocumentRegistered(documentHash, verificationCode, category, msg.sender, block.timestamp);
    }

    /// @notice Revoke a document. Only the original registrar may revoke.
    function revoke(bytes32 documentHash) external {
        Record storage record = byHash[documentHash];
        if (record.registeredAt == 0) revert NotFound(documentHash);
        if (record.registrar != msg.sender) revert NotRegistrar(msg.sender);
        if (record.revoked) revert AlreadyRevoked(documentHash);
        record.revoked = true;
        emit DocumentRevoked(documentHash, record.verificationCode);
    }

    /// @return exists Whether the hash is registered.
    /// @return revoked Whether the record has been revoked.
    /// @return registeredAt Unix timestamp of registration (0 if not found).
    /// @return verificationCode The public verification code.
    function verify(bytes32 documentHash)
        external
        view
        returns (bool exists, bool revoked, uint256 registeredAt, string memory verificationCode)
    {
        Record storage record = byHash[documentHash];
        exists = record.registeredAt != 0;
        revoked = record.revoked;
        registeredAt = record.registeredAt;
        verificationCode = record.verificationCode;
    }

    function verifyByCode(string calldata verificationCode)
        external
        view
        returns (bool exists, bool revoked, uint256 registeredAt, bytes32 documentHash)
    {
        documentHash = hashByCode[verificationCode];
        Record storage record = byHash[documentHash];
        exists = record.registeredAt != 0;
        revoked = record.revoked;
        registeredAt = record.registeredAt;
    }
}
