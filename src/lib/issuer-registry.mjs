/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: src/lib/issuer-registry.mjs
 *	@Date: 2025-12-15T20:33:49-08:00 (1765859629)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T09:53:46-08:00 (1795888426)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Issuer Registry Management
 *
 * This module manages the issuer ID registry according to the custom UUID specification.
 * It handles issuer ID allocation, validation, and category management.
 *
 * The bundled issuer data and the registry's entries are private: the data is a frozen
 * module-scope constant that is never exported, the entries live in a private field, and
 * everything the registry returns is a frozen copy (or a fresh copy, for export() and
 * getStats()). Entries only change through registerCategoryA, registerCategoryB,
 * reserveFutureRFCBlock and import, which validate what they store.
 *
 * Ratified entries are the ones that ship with the package: the reserved IDs (0, 1 and 404)
 * and the bundled Category A and B issuers. They carry `ratified: true`, and nothing can
 * change, replace or remove them. Entries added at runtime carry `ratified: false`.
 */

import { ISSUER_CATEGORIES, ISSUER_ID_MASK } from "./constants.mjs";

/**
 * Copy a value deeply: plain objects and arrays are copied member by member and Dates get a
 * new Date, so the copy shares nothing mutable with the source.
 * @param {*} value - Value to copy
 * @returns {*} The copy
 */
function deepCopy(value) {
	if (value instanceof Date) return new Date(value.getTime());
	if (Array.isArray(value)) return value.map(deepCopy);
	if (value !== null && typeof value === "object") {
		const copy = {};
		for (const [key, member] of Object.entries(value)) copy[key] = deepCopy(member);
		return copy;
	}
	return value;
}

/**
 * Freeze an object and everything it holds.
 * A frozen Date can still be changed through its setters, so callers get their own Dates from
 * {@link snapshot} instead of relying on this.
 * @template T
 * @param {T} value - Value to freeze
 * @returns {T} The same value, frozen
 */
function deepFreeze(value) {
	if (value !== null && typeof value === "object") {
		Object.freeze(value);
		for (const member of Object.values(value)) deepFreeze(member);
	}
	return value;
}

/**
 * A frozen deep copy, safe to hand to a caller.
 * @template T
 * @param {T} value - Value to copy
 * @returns {T} Frozen copy
 */
function snapshot(value) {
	return deepFreeze(deepCopy(value));
}

/**
 * Whether an imported entry matches a ratified one: the same fields with the same values,
 * apart from the `ratified` flag itself (exports made before the flag existed don't carry it).
 * Ratified entries only hold primitive values, so a field compares with ===.
 * @param {object} ratified - The ratified entry
 * @param {object} candidate - The imported entry
 * @returns {boolean} True if they match
 */
function sameRatifiedEntry(ratified, candidate) {
	const keys = (entry) =>
		Object.keys(entry)
			.filter((key) => key !== "ratified")
			.sort();
	const ratifiedKeys = keys(ratified);
	const candidateKeys = keys(candidate);
	return (
		ratifiedKeys.length === candidateKeys.length &&
		ratifiedKeys.every((key, i) => key === candidateKeys[i] && ratified[key] === candidate[key])
	);
}

/**
 * The issuers registered with the specification.
 * Future RFC blocks aren't listed here: they're reserved at runtime through
 * {@link IssuerRegistry#reserveFutureRFCBlock}. The reserved IDs (0, 1 and 404) are added by the
 * registry itself.
 */
const ISSUER_DATA = deepFreeze({
	version: "1.0",
	description: "Custom UUID Issuer Registry - Well-Recognized Technology Entities and Open Source Contributors",
	lastUpdated: "2025-12-15",
	categoryA: {
		description: "Well-Recognized Technology Entities (IDs 2-255)",
		issuers: {
			2: {
				name: "Example Corp",
				description: "Placeholder for future real issuer registration",
				website: "https://example.com",
				registeredAt: "2025-12-15"
			}
		}
	},
	categoryB: {
		description: "Open Source Ecosystem Contributors (IDs 256-511)",
		issuers: {
			256: {
				name: "Example Open Source Project",
				description: "Placeholder for future real issuer registration",
				repository: "https://github.com/example/project",
				registeredAt: "2025-12-15"
			}
		}
	}
});

/**
 * The reserved, immutable issuer IDs and their entries. They're ratified.
 */
const RESERVED_ENTRIES = deepFreeze([
	[
		ISSUER_CATEGORIES.UNASSIGNED,
		{
			name: "Unassigned/Open",
			category: "Reserved",
			description: "Open for all use, unreserved",
			immutable: true,
			reserved: true,
			ratified: true
		}
	],
	[
		ISSUER_CATEGORIES.DRAFTER_RESERVED,
		{
			name: "Drafter Reserved",
			category: "Reserved",
			description: "Reserved for specification drafter",
			immutable: true,
			reserved: true,
			ratified: true
		}
	],
	[
		ISSUER_CATEGORIES.SPEC_ORIGINATOR,
		{
			name: "Specification Originator",
			category: "Reserved",
			description: "Reserved by specification originator",
			immutable: true,
			reserved: true,
			ratified: true
		}
	]
]);

/**
 * Issuer Registry for managing issuer ID assignments
 */
class IssuerRegistry {
	/** @type {Map<number, object>} Issuer ID → frozen entry */
	#registry = new Map();

	constructor() {
		this.#addRatifiedEntries(this.#registry);
	}

	/**
	 * Add the ratified entries to a registry map: the reserved IDs and the bundled Category A
	 * and Category B issuers.
	 * @param {Map<number, object>} registry - Map to fill
	 */
	#addRatifiedEntries(registry) {
		for (const [id, entry] of RESERVED_ENTRIES) registry.set(id, entry);
		const categories = [
			["Category A", ISSUER_DATA.categoryA.issuers, (id) => this.#validateCategoryAID(id)],
			["Category B", ISSUER_DATA.categoryB.issuers, (id) => this.#validateCategoryBID(id)]
		];
		for (const [category, issuers, validate] of categories) {
			for (const [idStr, info] of Object.entries(issuers)) {
				const id = parseInt(idStr, 10);
				validate(id);
				registry.set(id, snapshot({ ...info, category, immutable: false, reserved: false, ratified: true }));
			}
		}
	}

	/**
	 * Register a new issuer in Category A (Well-Recognized Technology Entities)
	 * @param {number} issuerID - Issuer ID (2-255)
	 * @param {string} name - Organization name
	 * @param {string} description - Description
	 * @returns {boolean} True if registration successful
	 */
	registerCategoryA(issuerID, name, description) {
		this.#validateCategoryAID(issuerID);
		return this.#register(issuerID, name, "Category A", description);
	}

	/**
	 * Register a new issuer in Category B (Open Source Ecosystem Contributors)
	 * @param {number} issuerID - Issuer ID (256-511)
	 * @param {string} name - Organization/Project name
	 * @param {string} description - Description
	 * @returns {boolean} True if registration successful
	 */
	registerCategoryB(issuerID, name, description) {
		this.#validateCategoryBID(issuerID);
		return this.#register(issuerID, name, "Category B", description);
	}

	/**
	 * Store a validated Category A or B registration
	 * @param {number} issuerID - Issuer ID, already range-checked
	 * @param {string} name - Organization/Project name
	 * @param {string} category - "Category A" or "Category B"
	 * @param {string} description - Description
	 * @returns {boolean} True
	 */
	#register(issuerID, name, category, description) {
		if (this.#registry.has(issuerID)) {
			throw new Error(`Issuer ID ${issuerID} is already registered`);
		}

		this.#registry.set(
			issuerID,
			snapshot({
				name,
				category,
				description,
				immutable: false,
				reserved: false,
				ratified: false,
				registeredAt: new Date()
			})
		);

		return true;
	}

	/**
	 * Reserve a block of issuer IDs for future RFC expansion
	 * @param {number} startID - Starting issuer ID (512-ISSUER_ID_MASK)
	 * @param {number} count - Number of IDs to reserve (minimum 16)
	 * @param {string} description - Description of the reservation
	 * @returns {boolean} True if reservation successful
	 */
	reserveFutureRFCBlock(startID, count, description) {
		if (count < 16) {
			throw new Error("Future RFC reservations must be at least 16 IDs");
		}

		if (
			!Number.isInteger(startID) ||
			!Number.isInteger(count) ||
			startID < ISSUER_CATEGORIES.RFC_EXPANSION_START ||
			startID + count - 1 > ISSUER_CATEGORIES.RFC_EXPANSION_END
		) {
			throw new Error(`Invalid future RFC range: ${startID}-${startID + count - 1}`);
		}

		// Check if any IDs in the range are already registered
		for (let id = startID; id < startID + count; id++) {
			if (this.#registry.has(id)) {
				throw new Error(`Issuer ID ${id} is already registered`);
			}
		}

		// Reserve the entire block
		const reservedAt = new Date();
		for (let id = startID; id < startID + count; id++) {
			this.#registry.set(
				id,
				snapshot({
					name: `Future RFC Block ${startID}-${startID + count - 1}`,
					category: "Future RFC",
					description,
					immutable: false,
					reserved: true,
					ratified: false,
					blockStart: startID,
					blockSize: count,
					reservedAt
				})
			);
		}

		return true;
	}

	/**
	 * Get issuer information by ID
	 * @param {number} issuerID - Issuer ID to lookup
	 * @returns {Readonly<object>|null} Frozen copy of the issuer information, or null if not found
	 */
	getIssuer(issuerID) {
		const entry = this.#registry.get(issuerID);
		return entry ? snapshot(entry) : null;
	}

	/**
	 * Check if an issuer ID is available for registration
	 * @param {number} issuerID - Issuer ID to check
	 * @returns {boolean} True if available
	 */
	isAvailable(issuerID) {
		this.#validateIssuerID(issuerID);
		return !this.#registry.has(issuerID) && !this.#isReservedRange(issuerID);
	}

	/**
	 * Get all issuers in a specific category
	 * @param {string} category - Category name ('Category A', 'Category B', 'Reserved', 'Future RFC')
	 * @returns {ReadonlyArray<Readonly<object>>} Frozen array of frozen issuer entries, sorted by ID
	 */
	getByCategory(category) {
		const result = [];
		for (const [id, info] of this.#registry.entries()) {
			if (info.category === category) {
				result.push(snapshot({ id, ...info }));
			}
		}
		return Object.freeze(result.sort((a, b) => a.id - b.id));
	}

	/**
	 * Get next available issuer ID in a category
	 * @param {string} category - 'A' or 'B'
	 * @returns {number|null} Next available ID or null if none available
	 */
	getNextAvailable(category) {
		let start, end;

		if (category === "A") {
			start = ISSUER_CATEGORIES.CATEGORY_A_START;
			end = ISSUER_CATEGORIES.CATEGORY_A_END;
		} else if (category === "B") {
			start = ISSUER_CATEGORIES.CATEGORY_B_START;
			end = ISSUER_CATEGORIES.CATEGORY_B_END;
		} else {
			throw new Error('Invalid category. Use "A" or "B"');
		}

		for (let id = start; id <= end; id++) {
			if (!this.#registry.has(id)) {
				return id;
			}
		}

		return null; // No available IDs
	}

	/**
	 * Validate issuer ID is in valid range
	 * @param {number} issuerID - Issuer ID to validate
	 */
	#validateIssuerID(issuerID) {
		if (!Number.isInteger(issuerID) || issuerID < 0 || issuerID > ISSUER_ID_MASK) {
			throw new Error(`Invalid issuer ID: ${issuerID}. Must be 0-${ISSUER_ID_MASK}.`);
		}
	}

	/**
	 * Validate issuer ID is in Category A range
	 * @param {number} issuerID - Issuer ID to validate
	 */
	#validateCategoryAID(issuerID) {
		this.#validateIssuerID(issuerID);
		if (issuerID < ISSUER_CATEGORIES.CATEGORY_A_START || issuerID > ISSUER_CATEGORIES.CATEGORY_A_END) {
			throw new Error(
				`Invalid Category A issuer ID: ${issuerID}. Must be ${ISSUER_CATEGORIES.CATEGORY_A_START}-${ISSUER_CATEGORIES.CATEGORY_A_END}.`
			);
		}
	}

	/**
	 * Validate issuer ID is in Category B range
	 * @param {number} issuerID - Issuer ID to validate
	 */
	#validateCategoryBID(issuerID) {
		this.#validateIssuerID(issuerID);
		if (issuerID < ISSUER_CATEGORIES.CATEGORY_B_START || issuerID > ISSUER_CATEGORIES.CATEGORY_B_END) {
			throw new Error(
				`Invalid Category B issuer ID: ${issuerID}. Must be ${ISSUER_CATEGORIES.CATEGORY_B_START}-${ISSUER_CATEGORIES.CATEGORY_B_END}.`
			);
		}
	}

	/**
	 * Validate issuer ID is in the Future RFC range
	 * @param {number} issuerID - Issuer ID to validate
	 */
	#validateFutureRFCID(issuerID) {
		// The range ends at ISSUER_ID_MASK, which #validateIssuerID already enforces.
		this.#validateIssuerID(issuerID);
		if (issuerID < ISSUER_CATEGORIES.RFC_EXPANSION_START) {
			throw new Error(
				`Invalid Future RFC issuer ID: ${issuerID}. Must be ${ISSUER_CATEGORIES.RFC_EXPANSION_START}-${ISSUER_CATEGORIES.RFC_EXPANSION_END}.`
			);
		}
	}

	/**
	 * Check if issuer ID is in a reserved range
	 * @param {number} issuerID - Issuer ID to check
	 * @returns {boolean} True if in reserved range
	 */
	#isReservedRange(issuerID) {
		// Check immutable reserved IDs
		return (
			issuerID === ISSUER_CATEGORIES.UNASSIGNED ||
			issuerID === ISSUER_CATEGORIES.DRAFTER_RESERVED ||
			issuerID === ISSUER_CATEGORIES.SPEC_ORIGINATOR
		);
	}

	/**
	 * Export registry data for persistence
	 * @returns {object} Registry data (a fresh copy; changing it doesn't change the registry)
	 */
	export() {
		const data = {};
		for (const [id, info] of this.#registry.entries()) {
			data[id] = deepCopy(info);
		}
		return {
			version: "1.0",
			exportedAt: new Date(),
			registry: data
		};
	}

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
	import(data) {
		if (!data || !data.registry) {
			throw new Error("Invalid import data format");
		}

		const validators = {
			"Category A": (id) => this.#validateCategoryAID(id),
			"Category B": (id) => this.#validateCategoryBID(id),
			"Future RFC": (id) => this.#validateFutureRFCID(id)
		};

		const next = new Map();
		this.#addRatifiedEntries(next);

		for (const [id, info] of Object.entries(data.registry)) {
			const issuerID = Number(id);
			this.#validateIssuerID(issuerID);
			if (info === null || typeof info !== "object") {
				throw new Error(`Invalid registry entry for issuer ID ${issuerID}`);
			}
			const ratified = next.get(issuerID);
			if (ratified) {
				if (!sameRatifiedEntry(ratified, info)) {
					throw new Error(`Issuer ID ${issuerID} is ratified and can't be changed by import()`);
				}
				continue;
			}
			if (info.ratified === true) {
				throw new Error(`Issuer ID ${issuerID} isn't ratified; import() can't mark it ratified`);
			}
			const validate = Object.prototype.hasOwnProperty.call(validators, info.category) ? validators[info.category] : null;
			if (!validate) {
				throw new Error(`Invalid category for issuer ID ${issuerID}: ${info.category}`);
			}
			validate(issuerID);
			next.set(issuerID, snapshot({ ...info, ratified: false }));
		}

		this.#registry = next;
	}

	/**
	 * Get registry statistics
	 * @returns {object} Registry statistics
	 */
	getStats() {
		const stats = {
			total: this.#registry.size,
			categoryA: 0,
			categoryB: 0,
			reserved: 0,
			futureRFC: 0,
			ratified: 0,
			available: {
				categoryA: 0,
				categoryB: 0,
				futureRFC: 0
			}
		};

		// Count registered issuers
		for (const info of this.#registry.values()) {
			if (info.ratified) stats.ratified++;
			switch (info.category) {
				case "Category A":
					stats.categoryA++;
					break;
				case "Category B":
					stats.categoryB++;
					break;
				case "Reserved":
					stats.reserved++;
					break;
				case "Future RFC":
					stats.futureRFC++;
					break;
			}
		}

		// Count available slots
		for (let id = ISSUER_CATEGORIES.CATEGORY_A_START; id <= ISSUER_CATEGORIES.CATEGORY_A_END; id++) {
			if (!this.#registry.has(id)) stats.available.categoryA++;
		}

		for (let id = ISSUER_CATEGORIES.CATEGORY_B_START; id <= ISSUER_CATEGORIES.CATEGORY_B_END; id++) {
			if (!this.#registry.has(id)) stats.available.categoryB++;
		}

		for (let id = ISSUER_CATEGORIES.RFC_EXPANSION_START; id <= ISSUER_CATEGORIES.RFC_EXPANSION_END; id++) {
			if (!this.#registry.has(id)) stats.available.futureRFC++;
		}

		return stats;
	}
}

export { IssuerRegistry };
