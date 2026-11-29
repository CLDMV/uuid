/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/lib/issuer-registry.d.mts
 *	@Date: 2025-12-15T20:33:49-08:00 (1765859629)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T09:53:50-08:00 (1795888430)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Issuer Registry for managing issuer ID assignments
 */
export class IssuerRegistry {
    /**
     * Register a new issuer in Category A (Well-Recognized Technology Entities)
     * @param {number} issuerID - Issuer ID (2-255)
     * @param {string} name - Organization name
     * @param {string} description - Description
     * @returns {boolean} True if registration successful
     */
    registerCategoryA(issuerID: number, name: string, description: string): boolean;
    /**
     * Register a new issuer in Category B (Open Source Ecosystem Contributors)
     * @param {number} issuerID - Issuer ID (256-511)
     * @param {string} name - Organization/Project name
     * @param {string} description - Description
     * @returns {boolean} True if registration successful
     */
    registerCategoryB(issuerID: number, name: string, description: string): boolean;
    /**
     * Reserve a block of issuer IDs for future RFC expansion
     * @param {number} startID - Starting issuer ID (512-ISSUER_ID_MASK)
     * @param {number} count - Number of IDs to reserve (minimum 16)
     * @param {string} description - Description of the reservation
     * @returns {boolean} True if reservation successful
     */
    reserveFutureRFCBlock(startID: number, count: number, description: string): boolean;
    /**
     * Get issuer information by ID
     * @param {number} issuerID - Issuer ID to lookup
     * @returns {Readonly<object>|null} Frozen copy of the issuer information, or null if not found
     */
    getIssuer(issuerID: number): Readonly<object> | null;
    /**
     * Check if an issuer ID is available for registration
     * @param {number} issuerID - Issuer ID to check
     * @returns {boolean} True if available
     */
    isAvailable(issuerID: number): boolean;
    /**
     * Get all issuers in a specific category
     * @param {string} category - Category name ('Category A', 'Category B', 'Reserved', 'Future RFC')
     * @returns {ReadonlyArray<Readonly<object>>} Frozen array of frozen issuer entries, sorted by ID
     */
    getByCategory(category: string): ReadonlyArray<Readonly<object>>;
    /**
     * Get next available issuer ID in a category
     * @param {string} category - 'A' or 'B'
     * @returns {number|null} Next available ID or null if none available
     */
    getNextAvailable(category: string): number | null;
    /**
     * Export registry data for persistence
     * @returns {object} Registry data (a fresh copy; changing it doesn't change the registry)
     */
    export(): object;
    /**
     * Import registry data, replacing the runtime entries. Ratified entries always stay.
     * A payload may leave ratified entries out, or carry them exactly as {@link IssuerRegistry#export}
     * wrote them (with or without the `ratified` flag); a payload that changes one, or marks
     * another ID ratified, is refused with an error naming the ID. Every other entry must sit in its
     * category's range ("Category A", "Category B" or "Future RFC") and is stored with
     * `ratified: false`. The registry keeps its own copy of the data, and an import that throws
     * leaves the registry unchanged.
     * @param {object} data - Registry data to import, in the shape {@link IssuerRegistry#export} returns
     */
    import(data: object): void;
    /**
     * Get registry statistics
     * @returns {object} Registry statistics
     */
    getStats(): object;
    #private;
}
//# sourceMappingURL=issuer-registry.d.mts.map