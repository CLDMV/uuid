/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: src/uuid.mjs
 *	@Date: 2025-12-15T20:33:49-08:00 (1765859629)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T09:53:47-08:00 (1795888427)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Custom UUID Implementation
 *
 * This module implements the custom UUID specification that extends RFC 4122
 * with new variant structures, subvariant branches, and issuer-based identification.
 *
 * Specification Compliance:
 * - variant = 111 (bits 64-66): Entry into custom namespace
 * - subvariant (bits 67-68): Defines variant type
 * - version (bits 75-78): Version identifier (4 bits)
 * - issuer ID (bits 79-88): 10-bit issuer identification (Issuer Variant only)
 */

import { randomBytes } from "@cldmv/uuid/rng";
import { toHex, fromHex, toBufferLike } from "@cldmv/uuid/bytes";
import { BitUtils } from "./lib/bit-utils.mjs";
import { toTimestampBigInt, toTimestampNumber, writeTimestamp, writeStoredMagnitude, readStoredMagnitude } from "./lib/timestamp.mjs";
import {
	VARIANT_BITS,
	SUBVARIANT_TIMESTAMP,
	SUBVARIANT_ISSUER,
	VERSION_START_BIT,
	VERSION_BIT_COUNT,
	ISSUER_ID_START_BIT,
	ISSUER_ID_BIT_COUNT,
	ISSUER_ID_MASK,
	ISSUER_CATEGORIES,
	isSecondsVersion,
	timestampLayout,
	issuerCategoryName
} from "./lib/constants.mjs";
import * as rfcUuids from "./lib/versions/rfc/index.mjs";
import { describeBytes, classify, toTicks } from "./lib/describe.mjs";
import { entropy as buildEntropy } from "./lib/entropy.mjs";

/**
 * The byte container toBuffer() returns: a Buffer in Node, a plain Uint8Array elsewhere.
 * `#bytes-type` (package.json `imports`) resolves to a Buffer alias under the `node`
 * condition and to a Uint8Array alias otherwise.
 * @typedef {import("#bytes-type").Bytes} Bytes
 */

/**
 * Options shared by the RFC generators that can write into a caller-supplied buffer.
 * @typedef {object} RFCBufferOptions
 * @property {Uint8Array} [buf] - Buffer to write the UUID into; when given, the generator returns it instead of a string
 * @property {number} [offset] - Offset in `buf` to start writing at (default 0)
 */

/**
 * Options for {@link UUID.v1} and {@link UUID.v6}. `node` is the 6-byte node id (MAC address),
 * `clockseq` the 14-bit clock sequence, `msecs` the timestamp in milliseconds since the Unix
 * epoch, and `nsecs` additional 100-nanosecond intervals.
 * @typedef {RFCBufferOptions & { node?: ArrayLike<number>, clockseq?: number, msecs?: number, nsecs?: number }} TimeOptions
 */

/**
 * Options for {@link UUID.v4}. `random` supplies the 16 random bytes instead of generating them.
 * @typedef {RFCBufferOptions & { random?: Uint8Array }} V4Options
 */

/**
 * Options for {@link UUID.v7}. `msecs` is the timestamp in milliseconds since the Unix epoch.
 * @typedef {RFCBufferOptions & { msecs?: number }} V7Options
 */

/**
 * Options for {@link UUID.v8}. `data` supplies the 16 bytes of custom data instead of random bytes.
 * @typedef {RFCBufferOptions & { data?: Uint8Array }} V8Options
 */

/**
 * Result of {@link UUID#getInfo}. Every UUID gets every field; a field its variant doesn't define is null.
 * @typedef {object} UUIDInfo
 * @property {string} uuid - Canonical string form
 * @property {boolean} isUUID - True for a well-formed UUID: an RFC 4122/9562 id with version 1-8, the Nil or Max id, or a CLDMV id
 * @property {boolean} isCLDMV - True for a CLDMV id (variant 111); the RFC Max id is not one
 * @property {0|2|6|7} variant - The variant as a number: NCS 0 (prefix 0), RFC 4122/9562 2 (prefix 10, Nil and Max included), Microsoft 6 (110), CLDMV 7 (111). {@link UUID#getVariant} gives the raw bits 64-66
 * @property {"NCS"|"RFC 4122/9562"|"Microsoft"|"CLDMV"} variantFamily - Family the variant bits select; the RFC Nil and Max ids are "RFC 4122/9562"
 * @property {number|null} subvariant - Bits 67-68 for a CLDMV id, otherwise null
 * @property {number|null} version - Bits 75-78 for a CLDMV id, bits 48-51 (the RFC version) for an RFC UUID, otherwise null
 * @property {string} fullVersion - variant.subvariant.version as numbers, 0 for a part the id doesn't have: "2.0.4" for RFC v4, "7.0.6" for TB, "7.1.1" for IA, "6.0.0" for Microsoft
 * @property {string|number|null} variantIdentifier - Same as {@link UUID#version}
 * @property {number|null} issuerID - Issuer ID for an Issuer Variant UUID, otherwise null
 * @property {string|null} issuerCategory - Issuer category name for an Issuer Variant UUID, otherwise null
 * @property {number|bigint|null} timestamp - Same as {@link UUID#getTimestamp}: on the Unix epoch, in `timestampUnit`
 * @property {"s"|"ms"|"100ns"|null} timestampUnit - "s" for TA, "ms" for TB and RFC v7, "100ns" for RFC v1 and v6, otherwise null
 * @property {string|null} date - ISO 8601 date of the timestamp (millisecond precision), null without a timestamp or outside the Date range
 * @property {boolean} isIssuerVariant - True for an Issuer Variant UUID
 * @property {boolean} isTimestampVariant - True for a Timestamp Variant UUID
 */

/**
 * UUID class implementing the new specification
 */
class UUID {
	/**
	 * Create a new UUID instance
	 * @param {Uint8Array|string|null} data - Optional UUID data to parse
	 */
	constructor(data = null) {
		/**
		 * The 16 UUID bytes.
		 * @type {Uint8Array}
		 * @private
		 */
		this._buffer = new Uint8Array(16);

		if (data !== null && data !== undefined) {
			this._parseFromData(data);
		}
	}

	/**
	 * Parse UUID from existing data
	 * @param {Uint8Array|string} data - UUID data to parse
	 * @private
	 */
	_parseFromData(data) {
		if (typeof data === "string") {
			// Remove dashes and convert hex string to buffer
			const hex = data.replace(/-/g, "");
			if (hex.length !== 32) {
				throw new Error("Invalid UUID string length");
			}
			this._buffer = fromHex(hex);
		} else if (data instanceof Uint8Array) {
			if (data.length !== 16) {
				throw new Error("Invalid UUID buffer length");
			}
			this._buffer = new Uint8Array(data);
		} else {
			throw new Error("Invalid UUID data type");
		}
	}

	/**
	 * Create a new Issuer Variant UUID
	 * @param {number} issuerID - Issuer ID (0-ISSUER_ID_MASK)
	 * @param {number} version - Version number
	 * @param {Uint8Array|null} [entropy] - Additional entropy data
	 * @returns {UUID} New UUID instance
	 */
	static createIssuerVariant(issuerID, version, entropy = null) {
		const uuid = new UUID();

		// Validate issuer ID
		if (!Number.isInteger(issuerID) || issuerID < 0 || issuerID > ISSUER_ID_MASK) {
			throw new Error(`Invalid issuer ID: ${issuerID}. Must be 0-${ISSUER_ID_MASK}.`);
		}

		// Set variant (bits 64-66) = 111
		uuid._setVariant(VARIANT_BITS);

		// Set subvariant (bits 67-68) = 01 (Issuer Variant)
		uuid._setSubvariant(SUBVARIANT_ISSUER);

		// Set version (bits 75-78)
		uuid._setVersion(version);

		// Set issuer ID (bits 78-87)
		uuid._setIssuerID(issuerID);

		// Fill remaining bits with entropy
		if (!entropy) {
			entropy = randomBytes(16);
		}
		uuid._fillEntropy(entropy);

		return uuid;
	}

	/**
	 * Create a new Timestamp Variant UUID
	 * Versions 1, 3 and 5 store seconds; versions 2, 4 and 6 store milliseconds. Versions 5 and 6 (what TA and TB mint) lay the whole magnitude out most significant bit first, so byte order follows time across the full ±(2^69 - 1). Versions 3 and 4 (ordered layout) follow time within ±(2^63 - 1); versions 1 and 2 keep the legacy low-word-first layout.
	 * @param {number|bigint|string|Date|null|undefined} timestamp - Timestamp value (null/undefined defaults to the current time)
	 * @param {number} version - Version number (5, 3 or 1 for seconds; 6, 4 or 2 for milliseconds)
	 * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
	 * @returns {UUID} New UUID instance
	 */
	static createTimestampVariant(timestamp, version, entropy = null) {
		const uuid = new UUID();

		// Use current time if timestamp not provided
		// Versions 1, 3 and 5: seconds; versions 2, 4 and 6: milliseconds
		const seconds = isSecondsVersion(version);
		if (timestamp === undefined || timestamp === null) {
			if (seconds) {
				timestamp = Math.floor(Date.now() / 1000); // seconds
			} else {
				timestamp = Date.now(); // milliseconds
			}
		}

		// Validate and convert to an exact bigint in the stored unit (a Date becomes seconds or milliseconds)
		const timestampValue = toTimestampBigInt(timestamp, seconds ? "s" : "ms");

		// Set variant (bits 64-66) = 111
		uuid._setVariant(VARIANT_BITS);

		// Set subvariant (bits 67-68) = 00 (Timestamp Variant)
		uuid._setSubvariant(SUBVARIANT_TIMESTAMP);

		// Set version (bits 75-78)
		uuid._setVersion(version);

		// Fill entropy bits (79-127) if provided, or generate random entropy
		if (!entropy) {
			entropy = randomBytes(16);
		}

		// Copy entropy starting from bit 79 (byte 9, bit 7)
		// Bits 79-127 = 49 bits = 6.125 bytes
		// We'll copy bytes 9-15 from entropy, preserving already-set bits
		const entropyStartByte = 9;

		// Apply entropy while preserving immutable fields
		for (let i = entropyStartByte; i < 16; i++) {
			uuid._buffer[i] = entropy[i];
		}

		// Restore immutable fields that might have been overwritten by entropy
		uuid._setVariant(VARIANT_BITS);
		uuid._setSubvariant(SUBVARIANT_TIMESTAMP);
		uuid._setVersion(version);

		// Set timestamp AFTER entropy to ensure timestamp bits are not overwritten
		// Timestamp occupies bits 0-63 and 69-74 (70 bits total: 1 sign + 69 magnitude)
		uuid._setTimestamp(timestampValue, timestampLayout(version));

		return uuid;
	}

	/**
	 * Create an issuer-based UUID (short name alias)
	 * @param {number} issuerID - Issuer ID (0-1023)
	 * @param {number} version - Version number
	 * @param {Uint8Array|null} [entropy] - Additional entropy data
	 * @returns {UUID} New UUID instance
	 */
	static issuer(issuerID, version, entropy = null) {
		return UUID.createIssuerVariant(issuerID, version, entropy);
	}

	/**
	 * Create a timestamp-based UUID (short name alias)
	 * @param {number|bigint|string|Date|null|undefined} timestamp - Timestamp value (null/undefined defaults to the current time)
	 * @param {number} version - Version number (5, 3 or 1 for seconds; 6, 4 or 2 for milliseconds)
	 * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
	 * @returns {UUID} New UUID instance
	 */
	static timestamp(timestamp, version, entropy = null) {
		return UUID.createTimestampVariant(timestamp, version, entropy);
	}

	/**
	 * Create a Timestamp Variant UUID in seconds (ultra-short alias)
	 * Subvariant 00 - Timestamp-based identification (seconds precision). Mints version 5, the full layout; versions 1 and 3 (older layouts) are still decoded.
	 * @param {number|bigint|string|Date|null} [timestamp] - Timestamp value (optional, defaults to the current time)
	 * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
	 * @returns {UUID} New UUID instance
	 */
	static TA(timestamp, entropy = null) {
		return UUID.createTimestampVariant(timestamp, 5, entropy);
	}

	/**
	 * Create Issuer Variant v1 UUID (ultra-short alias)
	 * Subvariant 01 - Issuer-based identification
	 * @param {number} issuerID - Issuer ID (0-1023)
	 * @param {Uint8Array|null} [entropy] - Additional entropy data
	 * @returns {UUID} New UUID instance
	 */
	static IA(issuerID, entropy = null) {
		return UUID.createIssuerVariant(issuerID, 1, entropy);
	}

	/**
	 * Create a Timestamp Variant UUID in milliseconds (ultra-short alias)
	 * Subvariant 00 - Timestamp-based identification (milliseconds precision). Mints version 6, the full layout; versions 2 and 4 (older layouts) are still decoded.
	 * @param {number|bigint|string|Date|null} [timestamp] - Timestamp value (optional, defaults to the current time)
	 * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
	 * @returns {UUID} New UUID instance
	 */
	static TB(timestamp, entropy = null) {
		return UUID.createTimestampVariant(timestamp, 6, entropy);
	}

	/**
	 * Build the `entropy` argument for `UUID.TA()` / `UUID.TB()` from an optional seed.
	 * Fills the 49 entropy bits TA/TB keep (bits 79-127) with a per-tick counter (12 bits), the first 16 bits of SHA-1(seed) or random bits without a seed, and 21 random bits.
	 * Two calls in one module instance on the same tick never return the same bytes, at any `bits` of 12 or more. Always stamp the id with the returned `.timestamp` (`UUID.TB(e.timestamp, e)`); `UUID.TB(undefined, e)` gives up the no-repeat guarantee on overflow, with "advance", or after the clock steps back.
	 * Use precision "s" with TA, which stores seconds.
	 * `bits` sets how much entropy is filled, in bits (default 49, the TA/TB layout above): the same fields fill the last `bits` bits, cut where the length runs out. Under 28 bits the seed fingerprint keeps only its top bits, under 12 the counter keeps only its low bits.
	 * @param {import("./lib/entropy.mjs").EntropyOptions} [options] - Seed, precision ("ms" for TB, "s" for TA), length in bits (default 49) and overflow handling ("wait" by default for "ms", "advance" for "s")
	 * @returns {import("./lib/entropy.mjs").EntropyBytes} 16-byte array (longer past 128 bits) with the tick used as `.timestamp`
	 * @example
	 * const e = UUID.entropy({ seed: "rummage · main" });
	 * const id = UUID.TB(e.timestamp, e);
	 * @example
	 * const s = UUID.entropy({ seed: "rummage · main", precision: "s" });
	 * const id = UUID.TA(s.timestamp, s);
	 */
	static entropy(options) {
		return buildEntropy(options);
	}

	/**
	 * Set 70-bit timestamp according to specification
	 * @param {number|bigint|string|Date} timestampValue - Timestamp value (in seconds for versions 1, 3 and 5, milliseconds for versions 2, 4 and 6); any whole number within ±(2^69 - 1)
	 * @param {import("./lib/timestamp.mjs").TimestampLayout} [layout] - Bit layout to write: "full" (versions 5 and 6), "ordered" (3 and 4) or "legacy" (1 and 2)
	 * @private
	 */
	_setTimestamp(timestampValue, layout = "full") {
		writeTimestamp(this._buffer, toTimestampBigInt(timestampValue), layout);
	}

	/**
	 * Write the 69-bit stored magnitude (already in negative-ordering form) into segment A (bits 1-63) and bits 69-74
	 * @param {bigint} storedMagnitude - Stored 69-bit magnitude
	 * @param {import("./lib/timestamp.mjs").TimestampLayout} layout - Bit layout to write: "full" (versions 5 and 6), "ordered" (3 and 4) or "legacy" (1 and 2)
	 * @private
	 */
	_setStoredMagnitude(storedMagnitude, layout) {
		writeStoredMagnitude(this._buffer, storedMagnitude, layout);
	}

	/**
	 * Read the 69-bit stored magnitude (negative-ordering form) from segment A and bits 69-74, choosing the layout by version
	 * @returns {bigint} Stored 69-bit magnitude
	 * @private
	 */
	_getStoredMagnitude() {
		return readStoredMagnitude(this._buffer, timestampLayout(this.getVersion()));
	}

	/**
	 * Fill remaining bits with entropy while preserving immutable fields
	 * @param {Uint8Array|null} [entropy] - Entropy data
	 * @private
	 */
	_fillEntropy(entropy) {
		// Save immutable field values before filling entropy
		const variant = this.getVariant();
		const subvariant = this.getSubvariant();
		const version = this.getVersion();
		const issuerID = this.getIssuerID();

		// Apply entropy to entire buffer
		this._buffer.set(entropy);

		// Restore immutable fields with saved values
		this._setVariant(variant);
		this._setSubvariant(subvariant);
		this._setVersion(version);
		this._setIssuerID(issuerID);
	}

	/**
	 * Set the variant field (internal method)
	 * @param {number} variant - Variant value
	 * @private
	 */
	_setVariant(variant) {
		BitUtils.setBits(this._buffer, 64, 3, variant);
	}

	/**
	 * Set the subvariant field (internal method)
	 * @param {number} subvariant - Subvariant value
	 * @private
	 */
	_setSubvariant(subvariant) {
		BitUtils.setBits(this._buffer, 67, 2, subvariant);
	}

	/**
	 * Set the version field (internal method)
	 * @param {number} version - Version value
	 * @private
	 */
	_setVersion(version) {
		BitUtils.setBits(this._buffer, VERSION_START_BIT, VERSION_BIT_COUNT, version);
	}

	/**
	 * Set the issuer ID field (internal method)
	 * @param {number} issuerID - Issuer ID value
	 * @private
	 */
	_setIssuerID(issuerID) {
		BitUtils.setBits(this._buffer, ISSUER_ID_START_BIT, ISSUER_ID_BIT_COUNT, issuerID);
	}

	/**
	 * Get the variant field
	 * @returns {number} Variant value (should be 7 for these UUIDs)
	 */
	getVariant() {
		return BitUtils.getBitsAsNumber(this._buffer, 64, 3);
	}

	/**
	 * Get the subvariant field
	 * @returns {number} Subvariant value
	 */
	getSubvariant() {
		return BitUtils.getBitsAsNumber(this._buffer, 67, 2);
	}

	/**
	 * Get the version field
	 * @returns {number} Version value
	 */
	getVersion() {
		return BitUtils.getBitsAsNumber(this._buffer, VERSION_START_BIT, VERSION_BIT_COUNT);
	}

	/**
	 * Get the issuer ID field
	 * @returns {number|null} Issuer ID (0-ISSUER_ID_MASK) for an Issuer Variant UUID, null for any other UUID
	 */
	getIssuerID() {
		// Only the Issuer Variant (variant 111, subvariant 01) has an issuer ID. Elsewhere
		// bits 79-88 are timestamp-variant entropy, reserved-subvariant bits or RFC data.
		return describeBytes(this._buffer).issuerID;
	}

	/**
	 * Check if this is a well-formed UUID: an RFC 4122/9562 id with a defined version (1-8),
	 * the RFC Nil or Max id, or a CLDMV id (variant 111). NCS and Microsoft ids, and RFC-variant
	 * ids with version 0 or 9-15, return false.
	 * @returns {boolean} True for a well-formed UUID
	 */
	isUUID() {
		return describeBytes(this._buffer).isUUID;
	}

	/**
	 * Check if this is a CLDMV id (variant bits 64-66 = 111): TA, TB, IA or a reserved
	 * subvariant. The RFC Max id, whose bits are all ones, is an RFC id and returns false.
	 * @returns {boolean} True for a CLDMV id
	 */
	isCLDMV() {
		return classify(this._buffer).isCLDMV;
	}

	/**
	 * Check if this is an Issuer Variant UUID
	 * @returns {boolean} True if issuer variant
	 */
	isIssuerVariant() {
		return this.isCLDMV() && this.getSubvariant() === SUBVARIANT_ISSUER;
	}

	/**
	 * Check if this is a Timestamp Variant UUID
	 * @returns {boolean} True if timestamp variant
	 */
	isTimestampVariant() {
		return this.isCLDMV() && this.getSubvariant() === SUBVARIANT_TIMESTAMP;
	}

	/**
	 * Get the version/variant identifier (TA, TB, IA for CLDMV ids, or RFC version number)
	 * @returns {string|number|null} Version identifier (e.g., "TA", "TB", "IA", 1-8 for RFC, 0 for Nil, 15 for Max, or null if invalid)
	 * @example
	 * uuid.version(); // => "TA" for Timestamp v5 (and the older v3 and v1)
	 * uuid.version(); // => "TB" for Timestamp v6 (and the older v4 and v2)
	 * uuid.version(); // => "IA" for Issuer v1
	 * uuid.version(); // => 4 for RFC v4
	 */
	version() {
		return describeBytes(this._buffer).variantIdentifier;
	}

	/**
	 * Get issuer category based on issuer ID
	 * @returns {string|null} Issuer category name, or null if not an Issuer Variant
	 */
	getIssuerCategory() {
		const issuerID = this.getIssuerID();
		return issuerID === null ? null : issuerCategoryName(issuerID);
	}

	/**
	 * Check whether this is a Timestamp Variant UUID in an older layout: versions 1 and 2 (legacy low-word-first) or 3 and 4 (ordered, chronological only within ±(2^63 - 1))
	 * Select stored ids to rewrite with {@link UUID.migrate}.
	 * @returns {boolean} True for timestamp-variant versions 1 to 4
	 */
	isLegacyTimestampLayout() {
		if (!this.isTimestampVariant()) {
			return false;
		}
		const version = this.getVersion();
		return version >= 1 && version <= 4;
	}

	/**
	 * Rewrite a timestamp id in an older layout into the full layout: versions 1 and 3 become 5 (seconds), versions 2 and 4 become 6 (milliseconds)
	 * The sign, the timestamp value and the 49 entropy bits (bits 79-127) are carried over unchanged, so the mapping is deterministic: the same old id always migrates to the same new id. Ids already at version 5 or 6, and every non-timestamp UUID, come back as an equal copy. Throws only when the input cannot be parsed.
	 * @param {UUID|string|Uint8Array} input - A UUID instance, a UUID string, or a 16-byte buffer
	 * @returns {UUID} New UUID instance
	 * @example
	 * UUID.migrate("e7f2b400-0000-018b-e005-c289f23865d3").toString(); // version 2 -> version 6, same timestamp
	 */
	static migrate(input) {
		const source = input instanceof UUID ? input : new UUID(input);
		const result = new UUID(source._buffer);
		if (!source.isLegacyTimestampLayout()) {
			return result;
		}

		const stored = source._getStoredMagnitude();
		result._setVersion(isSecondsVersion(source.getVersion()) ? 5 : 6);
		result._setStoredMagnitude(stored, "full");
		return result;
	}

	/**
	 * Compare two UUIDs for sorting by time, exact across the whole 70-bit timestamp range and across layouts.
	 * UUIDs that hold a timestamp come first, ordered by that time on one scale: TA (seconds), TB (milliseconds), and RFC versions 7 (milliseconds) and 1 and 6 (100-ns intervals). A TA id stands for the start of its second. Ties fall back to byte order. Every other UUID comes after them in byte order. Use it where byte order isn't enough: a mix of layouts (versions 3/4 next to 5/6), version 3/4 ids past ±(2^63 - 1), or CLDMV and RFC ids together.
	 * @param {UUID|string|Uint8Array} a - First UUID (instance, string or 16-byte buffer)
	 * @param {UUID|string|Uint8Array} b - Second UUID (instance, string or 16-byte buffer)
	 * @returns {-1|0|1} Negative when a sorts first, positive when b does, 0 when the bytes are equal
	 * @example
	 * ids.sort(UUID.compare);
	 */
	static compare(a, b) {
		const left = a instanceof UUID ? a : new UUID(a);
		const right = b instanceof UUID ? b : new UUID(b);
		const leftTime = left._sortTime();
		const rightTime = right._sortTime();
		if (leftTime !== null && rightTime === null) return -1;
		if (leftTime === null && rightTime !== null) return 1;
		if (leftTime !== null && leftTime !== rightTime) return leftTime < rightTime ? -1 : 1;
		for (let i = 0; i < 16; i++) {
			if (left._buffer[i] !== right._buffer[i]) return left._buffer[i] < right._buffer[i] ? -1 : 1;
		}
		return 0;
	}

	/**
	 * The timestamp on one scale (100-ns ticks since the Unix epoch) for {@link UUID.compare}, or null for a UUID without a timestamp
	 * @returns {bigint|null} 100-ns ticks, or null
	 * @private
	 */
	_sortTime() {
		const { timestamp, timestampUnit } = describeBytes(this._buffer);
		if (timestamp === null) return null;
		return toTicks(timestamp, timestampUnit ?? "ms");
	}

	/**
	 * Get the timestamp a UUID holds: TA (seconds) and TB (milliseconds) ids, and RFC version 7 (Unix milliseconds) and versions 1 and 6 (100-ns intervals, converted to the Unix epoch). {@link UUID#getTimestampUnit} gives the unit.
	 * @returns {number|bigint|null} Timestamp on the Unix epoch in the id's own unit: a number while it is a safe integer, an exact bigint past ±(2^53 - 1), or null for a UUID without a timestamp
	 */
	getTimestamp() {
		const value = this.getTimestampBigInt();
		return value === null ? null : toTimestampNumber(value);
	}

	/**
	 * Get the timestamp a UUID holds as a bigint, exact across the whole range
	 * @returns {bigint|null} Timestamp on the Unix epoch in the id's own unit (see {@link UUID#getTimestampUnit}), or null for a UUID without a timestamp
	 */
	getTimestampBigInt() {
		return describeBytes(this._buffer).timestamp;
	}

	/**
	 * Get the unit of {@link UUID#getTimestamp}
	 * @returns {"s"|"ms"|"100ns"|null} "s" for TA ids, "ms" for TB and RFC v7 ids, "100ns" for RFC v1 and v6 ids, null for a UUID without a timestamp
	 */
	getTimestampUnit() {
		return describeBytes(this._buffer).timestampUnit;
	}

	/**
	 * Convert UUID to string representation
	 * @returns {string} UUID string with dashes
	 */
	toString() {
		const hex = toHex(this._buffer);
		return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
	}

	/**
	 * Convert UUID to buffer
	 * @returns {Bytes} UUID as a 16-byte copy: a Node Buffer (a Uint8Array subclass) in Node, a plain Uint8Array in environments without Buffer
	 */
	toBuffer() {
		return toBufferLike(this._buffer);
	}

	/**
	 * Return the primitive value of the UUID (string representation)
	 * This allows UUIDs to be automatically converted to strings when used in string contexts
	 * @returns {string} UUID string with dashes
	 */
	valueOf() {
		return this.toString();
	}

	/**
	 * Handle type coercion for different contexts
	 * @returns {string} UUID string representation
	 */
	[Symbol.toPrimitive]() {
		return this.toString();
	}

	/**
	 * Custom inspect for Node.js console output
	 * @returns {string} UUID string with dashes
	 */
	[Symbol.for("nodejs.util.inspect.custom")]() {
		return this.toString();
	}

	/**
	 * Convert UUID to JSON representation (as string)
	 * @returns {string} UUID string with dashes
	 */
	toJSON() {
		return this.toString();
	}

	/**
	 * Get the version/variant identifier (alias for version())
	 * @returns {string|number|null} Version identifier
	 * @deprecated Use .version() instead
	 */
	getVariantIdentifier() {
		return this.version();
	}

	/**
	 * Get detailed information about any UUID. Every UUID gets the same fields with the same
	 * meaning; a field the id's variant doesn't define is null.
	 * @returns {UUIDInfo} UUID information object
	 */
	getInfo() {
		const info = describeBytes(this._buffer);
		return {
			uuid: this.toString(),
			...info,
			timestamp: info.timestamp === null ? null : toTimestampNumber(info.timestamp)
		};
	}

	// ==================== Static Registry & Validation Methods ====================

	/**
	 * Get the shared issuer registry instance
	 * @returns {Promise<import("./lib/issuer-registry.mjs").IssuerRegistry>} Shared registry instance
	 */
	static async getRegistry() {
		// One promise for every caller, so concurrent first calls share one instance. It lives in
		// module scope rather than on the class, so it can't be read or replaced from outside.
		registryInstance ??= import("./lib/issuer-registry.mjs").then(({ IssuerRegistry }) => new IssuerRegistry());
		return registryInstance;
	}

	/**
	 * Register a new issuer in Category A
	 * @param {number} issuerID - Issuer ID (2-255)
	 * @param {string} name - Organization name
	 * @param {string} description - Description
	 * @returns {Promise<boolean>} True if successful
	 */
	static async registerIssuerA(issuerID, name, description) {
		const registry = await UUID.getRegistry();
		return registry.registerCategoryA(issuerID, name, description);
	}

	/**
	 * Register a new issuer in Category B
	 * @param {number} issuerID - Issuer ID (256-511)
	 * @param {string} name - Organization/Project name
	 * @param {string} description - Description
	 * @returns {Promise<boolean>} True if successful
	 */
	static async registerIssuerB(issuerID, name, description) {
		const registry = await UUID.getRegistry();
		return registry.registerCategoryB(issuerID, name, description);
	}

	/**
	 * Get issuer information by ID
	 * @param {number} issuerID - Issuer ID to lookup
	 * @returns {Promise<Readonly<object>|null>} Frozen copy of the issuer information, or null
	 */
	static async getIssuerInfo(issuerID) {
		const registry = await UUID.getRegistry();
		return registry.getIssuer(issuerID);
	}

	/**
	 * Normalize a validation input to its 16 bytes.
	 * Strings and UUID instances are converted; anything else is passed through
	 * so the validator reports it.
	 * @param {Uint8Array|string|UUID} input - UUID bytes, string or instance
	 * @returns {Uint8Array} UUID bytes
	 * @private
	 */
	static _validationBytes(input) {
		if (input instanceof UUID) return input._buffer;
		if (typeof input === "string") {
			const hex = input.replace(/-/g, "");
			if (!/^[0-9a-f]{32}$/i.test(hex)) {
				throw new Error("Invalid UUID string");
			}
			return fromHex(hex);
		}
		return input;
	}

	/**
	 * Validate a UUID for specification compliance
	 * @param {Uint8Array|string|UUID} buffer - UUID bytes, UUID string or UUID instance
	 * @returns {Promise<object>} Validation results
	 */
	static async validate(buffer) {
		const { UUIDValidator } = await import("./lib/validators.mjs");
		return UUIDValidator.validateCompleteUUID(UUID._validationBytes(buffer));
	}

	/**
	 * Generate a complete validation report for a UUID
	 * @param {Uint8Array|string|UUID} buffer - UUID bytes, UUID string or UUID instance
	 * @returns {Promise<object>} Detailed validation report
	 */
	static async validateDetailed(buffer) {
		const { UUIDValidator } = await import("./lib/validators.mjs");
		return UUIDValidator.generateValidationReport(UUID._validationBytes(buffer));
	}

	// RFC 4122 / RFC 9562 Standard UUID Methods
	// Delegates to lib/versions/rfc/

	/**
	 * Generate a version 1 (timestamp) UUID
	 * @overload
	 * @param {TimeOptions & { buf?: undefined }} [options] - Optional parameters
	 * @returns {string} UUID string
	 */
	/**
	 * Generate a version 1 (timestamp) UUID, written into `options.buf`
	 * @template {Uint8Array} T
	 * @overload
	 * @param {TimeOptions & { buf: T }} options - Options with the buffer to write into
	 * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
	 */
	/**
	 * Generate a version 1 (timestamp) UUID
	 * @param {TimeOptions} [options] - Optional parameters
	 * @returns {string|Uint8Array} UUID string, or `options.buf` when one is given
	 */
	static v1(options) {
		return rfcUuids.v1(options);
	}

	/**
	 * Generate a version 3 (namespace with MD5) UUID
	 * @param {string} name - Name to hash
	 * @param {string|Uint8Array} namespace - Namespace UUID
	 * @returns {string} UUID string
	 */
	static v3(name, namespace) {
		return rfcUuids.v3(name, namespace);
	}

	/**
	 * Generate a version 4 (random) UUID
	 * @overload
	 * @param {V4Options & { buf?: undefined }} [options] - Optional parameters
	 * @returns {string} UUID string
	 */
	/**
	 * Generate a version 4 (random) UUID, written into `options.buf`
	 * @template {Uint8Array} T
	 * @overload
	 * @param {V4Options & { buf: T }} options - Options with the buffer to write into
	 * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
	 */
	/**
	 * Generate a version 4 (random) UUID
	 * @param {V4Options} [options] - Optional parameters
	 * @returns {string|Uint8Array} UUID string, or `options.buf` when one is given
	 */
	static v4(options) {
		return rfcUuids.v4(options);
	}

	/**
	 * Generate a version 5 (namespace with SHA-1) UUID
	 * @param {string} name - Name to hash
	 * @param {string|Uint8Array} namespace - Namespace UUID
	 * @returns {string} UUID string
	 */
	static v5(name, namespace) {
		return rfcUuids.v5(name, namespace);
	}

	/**
	 * Generate a version 6 (timestamp, reordered) UUID
	 * @overload
	 * @param {TimeOptions & { buf?: undefined }} [options] - Optional parameters
	 * @returns {string} UUID string
	 */
	/**
	 * Generate a version 6 (timestamp, reordered) UUID, written into `options.buf`
	 * @template {Uint8Array} T
	 * @overload
	 * @param {TimeOptions & { buf: T }} options - Options with the buffer to write into
	 * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
	 */
	/**
	 * Generate a version 6 (timestamp, reordered) UUID
	 * @param {TimeOptions} [options] - Optional parameters
	 * @returns {string|Uint8Array} UUID string, or `options.buf` when one is given
	 */
	static v6(options) {
		return rfcUuids.v6(options);
	}

	/**
	 * Generate a version 7 (Unix Epoch) UUID
	 * @overload
	 * @param {V7Options & { buf?: undefined }} [options] - Optional parameters
	 * @returns {string} UUID string
	 */
	/**
	 * Generate a version 7 (Unix Epoch) UUID, written into `options.buf`
	 * @template {Uint8Array} T
	 * @overload
	 * @param {V7Options & { buf: T }} options - Options with the buffer to write into
	 * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
	 */
	/**
	 * Generate a version 7 (Unix Epoch) UUID
	 * @param {V7Options} [options] - Optional parameters
	 * @returns {string|Uint8Array} UUID string, or `options.buf` when one is given
	 */
	static v7(options) {
		return rfcUuids.v7(options);
	}

	/**
	 * Generate a version 8 (custom/experimental) UUID
	 * @overload
	 * @param {V8Options & { buf?: undefined }} [options] - Optional parameters
	 * @returns {string} UUID string
	 */
	/**
	 * Generate a version 8 (custom/experimental) UUID, written into `options.buf`
	 * @template {Uint8Array} T
	 * @overload
	 * @param {V8Options & { buf: T }} options - Options with the buffer to write into
	 * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
	 */
	/**
	 * Generate a version 8 (custom/experimental) UUID
	 * @param {V8Options} [options] - Optional parameters
	 * @returns {string|Uint8Array} UUID string, or `options.buf` when one is given
	 */
	static v8(options) {
		return rfcUuids.v8(options);
	}

	/**
	 * Convert UUID string to byte array
	 * @param {string} uuid - UUID string
	 * @returns {Uint8Array} 16-byte array
	 */
	static parse(uuid) {
		return rfcUuids.parse(uuid);
	}

	/**
	 * Convert byte array to UUID string
	 * @param {ArrayLike<number>} bytes - 16-byte array (Uint8Array, Buffer or plain array)
	 * @returns {string} UUID string
	 */
	static stringify(bytes) {
		return rfcUuids.stringify(bytes);
	}

	/**
	 * Validate UUID string format
	 * @param {string} uuid - UUID string to validate
	 * @returns {boolean} True if valid
	 */
	static validateRFC(uuid) {
		return rfcUuids.validate(uuid);
	}

	/**
	 * Detect version/variant identifier of UUID (handles both RFC and CLDMV ids)
	 * @param {string|Uint8Array|UUID} uuid - UUID string, buffer, or UUID instance
	 * @returns {string|number|null} Version identifier (e.g., "TA", "TB", "IA" for CLDMV ids, 1-8 for RFC, or null if invalid)
	 * @example
	 * UUID.version(uuidString); // => "TA" for Timestamp v1
	 * UUID.version(uuidString); // => "TB" for Timestamp v2
	 * UUID.version(uuidString); // => "IA" for Issuer v1
	 * UUID.version(uuidString); // => 4 for RFC v4
	 */
	static version(uuid) {
		// If it's already a UUID instance, use its method
		if (uuid instanceof UUID) {
			return uuid.version();
		}

		// Convert to UUID instance
		try {
			const uuidInstance = new UUID(uuid);
			return uuidInstance.version();
		} catch {
			// If parsing fails, try RFC version detection as fallback
			if (typeof uuid === "string") {
				return rfcUuids.version(uuid);
			}
			return null;
		}
	}

	/**
	 * Detect variant identifier (alias for version())
	 * @param {string|Uint8Array|UUID} uuid - UUID string, buffer, or UUID instance
	 * @returns {string|number|null} Version identifier
	 * @deprecated Use UUID.version() instead
	 */
	static detectVariant(uuid) {
		return UUID.version(uuid);
	}
}

/**
 * The shared issuer registry, created on the first {@link UUID.getRegistry} call.
 * @type {Promise<import("./lib/issuer-registry.mjs").IssuerRegistry>|undefined}
 */
let registryInstance;

// RFC UUID constants
UUID.NIL = rfcUuids.NIL;
UUID.MAX = rfcUuids.MAX;

// Standard namespaces for v3/v5
UUID.DNS = rfcUuids.DNS;
UUID.URL = rfcUuids.URL;
UUID.OID = rfcUuids.OID;
UUID.X500 = rfcUuids.X500;

// Export both uppercase and lowercase for convenience
export { UUID, UUID as uuid, ISSUER_CATEGORIES };
