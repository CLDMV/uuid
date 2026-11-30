/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/uuid.d.mts
 *	@Date: 2025-12-15T20:33:49-08:00 (1765859629)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T09:53:51-08:00 (1795888431)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * The byte container toBuffer() returns: a Buffer in Node, a plain Uint8Array elsewhere.
 * `#bytes-type` (package.json `imports`) resolves to a Buffer alias under the `node`
 * condition and to a Uint8Array alias otherwise.
 */
export type Bytes = import("#bytes-type").Bytes;
/**
 * Options shared by the RFC generators that can write into a caller-supplied buffer.
 */
export type RFCBufferOptions = {
    /**
     * - Buffer to write the UUID into; when given, the generator returns it instead of a string
     */
    buf?: Uint8Array<ArrayBufferLike> | undefined;
    /**
     * - Offset in `buf` to start writing at (default 0)
     */
    offset?: number | undefined;
};
/**
 * Options for {@link UUID.v1} and {@link UUID.v6}. `node` is the 6-byte node id (MAC address),
 * `clockseq` the 14-bit clock sequence, `msecs` the timestamp in milliseconds since the Unix
 * epoch, and `nsecs` additional 100-nanosecond intervals.
 */
export type TimeOptions = RFCBufferOptions & {
    node?: ArrayLike<number>;
    clockseq?: number;
    msecs?: number;
    nsecs?: number;
};
/**
 * Options for {@link UUID.v4}. `random` supplies the 16 random bytes instead of generating them.
 */
export type V4Options = RFCBufferOptions & {
    random?: Uint8Array;
};
/**
 * Options for {@link UUID.v7}. `msecs` is the timestamp in milliseconds since the Unix epoch.
 */
export type V7Options = RFCBufferOptions & {
    msecs?: number;
};
/**
 * Options for {@link UUID.v8}. `data` supplies the 16 bytes of custom data instead of random bytes.
 */
export type V8Options = RFCBufferOptions & {
    data?: Uint8Array;
};
/**
 * Result of {@link UUID#getInfo}. Every UUID gets every field; a field its variant doesn't define is null.
 */
export type UUIDInfo = {
    /**
     * - Canonical string form
     */
    uuid: string;
    /**
     * - True for a well-formed UUID: an RFC 4122/9562 id with version 1-8, the Nil or Max id, or a CLDMV id
     */
    isUUID: boolean;
    /**
     * - True for a CLDMV id (variant 111); the RFC Max id is not one
     */
    isCLDMV: boolean;
    /**
     * - The variant as a number: NCS 0 (prefix 0), RFC 4122/9562 2 (prefix 10, Nil and Max included), Microsoft 6 (110), CLDMV 7 (111). {@link UUID#getVariant} gives the raw bits 64-66
     */
    variant: 0 | 2 | 6 | 7;
    /**
     * - Family the variant bits select; the RFC Nil and Max ids are "RFC 4122/9562"
     */
    variantFamily: "NCS" | "RFC 4122/9562" | "Microsoft" | "CLDMV";
    /**
     * - Bits 67-68 for a CLDMV id, otherwise null
     */
    subvariant: number | null;
    /**
     * - Bits 75-78 for a CLDMV id, bits 48-51 (the RFC version) for an RFC UUID, otherwise null
     */
    version: number | null;
    /**
     * - variant.subvariant.version as numbers, 0 for a part the id doesn't have: "2.0.4" for RFC v4, "7.0.6" for TB, "7.1.1" for IA, "6.0.0" for Microsoft
     */
    fullVersion: string;
    /**
     * - Same as {@link UUID#version}
     */
    variantIdentifier: string | number | null;
    /**
     * - Issuer ID for an Issuer Variant UUID, otherwise null
     */
    issuerID: number | null;
    /**
     * - Issuer category name for an Issuer Variant UUID, otherwise null
     */
    issuerCategory: string | null;
    /**
     * - Same as {@link UUID#getTimestamp}: on the Unix epoch, in `timestampUnit`
     */
    timestamp: number | bigint | null;
    /**
     * - "s" for TA, "ms" for TB and RFC v7, "100ns" for RFC v1 and v6, otherwise null
     */
    timestampUnit: "s" | "ms" | "100ns" | null;
    /**
     * - ISO 8601 date of the timestamp (millisecond precision), null without a timestamp or outside the Date range
     */
    date: string | null;
    /**
     * - True for an Issuer Variant UUID
     */
    isIssuerVariant: boolean;
    /**
     * - True for a Timestamp Variant UUID
     */
    isTimestampVariant: boolean;
};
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
export class UUID {
    /**
     * Create a new Issuer Variant UUID
     * @param {number} issuerID - Issuer ID (0-ISSUER_ID_MASK)
     * @param {number} version - Version number
     * @param {Uint8Array|null} [entropy] - Additional entropy data
     * @returns {UUID} New UUID instance
     */
    static createIssuerVariant(issuerID: number, version: number, entropy?: Uint8Array | null): UUID;
    /**
     * Create a new Timestamp Variant UUID
     * Versions 1, 3 and 5 store seconds; versions 2, 4 and 6 store milliseconds. Versions 5 and 6 (what TA and TB mint) lay the whole magnitude out most significant bit first, so byte order follows time across the full ±(2^69 - 1). Versions 3 and 4 (ordered layout) follow time within ±(2^63 - 1); versions 1 and 2 keep the legacy low-word-first layout.
     * @param {number|bigint|string|Date|null|undefined} timestamp - Timestamp value (null/undefined defaults to the current time)
     * @param {number} version - Version number (5, 3 or 1 for seconds; 6, 4 or 2 for milliseconds)
     * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
     * @returns {UUID} New UUID instance
     */
    static createTimestampVariant(timestamp: number | bigint | string | Date | null | undefined, version: number, entropy?: Uint8Array | null): UUID;
    /**
     * Create an issuer-based UUID (short name alias)
     * @param {number} issuerID - Issuer ID (0-1023)
     * @param {number} version - Version number
     * @param {Uint8Array|null} [entropy] - Additional entropy data
     * @returns {UUID} New UUID instance
     */
    static issuer(issuerID: number, version: number, entropy?: Uint8Array | null): UUID;
    /**
     * Create a timestamp-based UUID (short name alias)
     * @param {number|bigint|string|Date|null|undefined} timestamp - Timestamp value (null/undefined defaults to the current time)
     * @param {number} version - Version number (5, 3 or 1 for seconds; 6, 4 or 2 for milliseconds)
     * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
     * @returns {UUID} New UUID instance
     */
    static timestamp(timestamp: number | bigint | string | Date | null | undefined, version: number, entropy?: Uint8Array | null): UUID;
    /**
     * Create a Timestamp Variant UUID in seconds (ultra-short alias)
     * Subvariant 00 - Timestamp-based identification (seconds precision). Mints version 5, the full layout; versions 1 and 3 (older layouts) are still decoded.
     * @param {number|bigint|string|Date|null} [timestamp] - Timestamp value (optional, defaults to the current time)
     * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
     * @returns {UUID} New UUID instance
     */
    static TA(timestamp?: number | bigint | string | Date | null, entropy?: Uint8Array | null): UUID;
    /**
     * Create Issuer Variant v1 UUID (ultra-short alias)
     * Subvariant 01 - Issuer-based identification
     * @param {number} issuerID - Issuer ID (0-1023)
     * @param {Uint8Array|null} [entropy] - Additional entropy data
     * @returns {UUID} New UUID instance
     */
    static IA(issuerID: number, entropy?: Uint8Array | null): UUID;
    /**
     * Create a Timestamp Variant UUID in milliseconds (ultra-short alias)
     * Subvariant 00 - Timestamp-based identification (milliseconds precision). Mints version 6, the full layout; versions 2 and 4 (older layouts) are still decoded.
     * @param {number|bigint|string|Date|null} [timestamp] - Timestamp value (optional, defaults to the current time)
     * @param {Uint8Array|null} [entropy] - Optional entropy for bits 79-127
     * @returns {UUID} New UUID instance
     */
    static TB(timestamp?: number | bigint | string | Date | null, entropy?: Uint8Array | null): UUID;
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
    static entropy(options?: import("./lib/entropy.mjs").EntropyOptions): import("./lib/entropy.mjs").EntropyBytes;
    /**
     * Rewrite a timestamp id in an older layout into the full layout: versions 1 and 3 become 5 (seconds), versions 2 and 4 become 6 (milliseconds)
     * The sign, the timestamp value and the 49 entropy bits (bits 79-127) are carried over unchanged, so the mapping is deterministic: the same old id always migrates to the same new id. Ids already at version 5 or 6, and every non-timestamp UUID, come back as an equal copy. Throws only when the input cannot be parsed.
     * @param {UUID|string|Uint8Array} input - A UUID instance, a UUID string, or a 16-byte buffer
     * @returns {UUID} New UUID instance
     * @example
     * UUID.migrate("e7f2b400-0000-018b-e005-c289f23865d3").toString(); // version 2 -> version 6, same timestamp
     */
    static migrate(input: UUID | string | Uint8Array): UUID;
    /**
     * Compare two UUIDs for sorting by time, exact across the whole 70-bit timestamp range and across layouts.
     * UUIDs that hold a timestamp come first, ordered by that time on one scale: TA (seconds), TB (milliseconds), and RFC versions 7 (milliseconds) and 1 and 6 (100-ns intervals). A TA id stands for the start of its second. Ties fall back to byte order. Every other UUID comes after them in byte order. Use it where byte order isn't enough: a mix of layouts (versions 3/4 next to 5/6), version 3/4 ids past ±(2^63 - 1), or CLDMV and RFC ids together.
     * @param {UUID|string|Uint8Array} a - First UUID (instance, string or 16-byte buffer)
     * @param {UUID|string|Uint8Array} b - Second UUID (instance, string or 16-byte buffer)
     * @returns {-1|0|1} Negative when a sorts first, positive when b does, 0 when the bytes are equal
     * @example
     * ids.sort(UUID.compare);
     */
    static compare(a: UUID | string | Uint8Array, b: UUID | string | Uint8Array): -1 | 0 | 1;
    /**
     * Get the shared issuer registry instance
     * @returns {Promise<import("./lib/issuer-registry.mjs").IssuerRegistry>} Shared registry instance
     */
    static getRegistry(): Promise<import("./lib/issuer-registry.mjs").IssuerRegistry>;
    /**
     * Register a new issuer in Category A
     * @param {number} issuerID - Issuer ID (2-255)
     * @param {string} name - Organization name
     * @param {string} description - Description
     * @returns {Promise<boolean>} True if successful
     */
    static registerIssuerA(issuerID: number, name: string, description: string): Promise<boolean>;
    /**
     * Register a new issuer in Category B
     * @param {number} issuerID - Issuer ID (256-511)
     * @param {string} name - Organization/Project name
     * @param {string} description - Description
     * @returns {Promise<boolean>} True if successful
     */
    static registerIssuerB(issuerID: number, name: string, description: string): Promise<boolean>;
    /**
     * Get issuer information by ID
     * @param {number} issuerID - Issuer ID to lookup
     * @returns {Promise<Readonly<object>|null>} Frozen copy of the issuer information, or null
     */
    static getIssuerInfo(issuerID: number): Promise<Readonly<object> | null>;
    /**
     * Normalize a validation input to its 16 bytes.
     * Strings and UUID instances are converted; anything else is passed through
     * so the validator reports it.
     * @param {Uint8Array|string|UUID} input - UUID bytes, string or instance
     * @returns {Uint8Array} UUID bytes
     * @private
     */
    private static _validationBytes;
    /**
     * Validate a UUID for specification compliance
     * @param {Uint8Array|string|UUID} buffer - UUID bytes, UUID string or UUID instance
     * @returns {Promise<object>} Validation results
     */
    static validate(buffer: Uint8Array | string | UUID): Promise<object>;
    /**
     * Generate a complete validation report for a UUID
     * @param {Uint8Array|string|UUID} buffer - UUID bytes, UUID string or UUID instance
     * @returns {Promise<object>} Detailed validation report
     */
    static validateDetailed(buffer: Uint8Array | string | UUID): Promise<object>;
    /**
     * Generate a version 1 (timestamp) UUID
     * @overload
     * @param {TimeOptions & { buf?: undefined }} [options] - Optional parameters
     * @returns {string} UUID string
     */
    static v1(options?: (RFCBufferOptions & {
        node?: ArrayLike<number>;
        clockseq?: number;
        msecs?: number;
        nsecs?: number;
    } & {
        buf?: undefined;
    }) | undefined): string;
    /**
     * Generate a version 1 (timestamp) UUID, written into `options.buf`
     * @template {Uint8Array} T
     * @overload
     * @param {TimeOptions & { buf: T }} options - Options with the buffer to write into
     * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
     */
    static v1<T extends Uint8Array>(options: TimeOptions & {
        buf: T;
    }): T;
    /**
     * Generate a version 3 (namespace with MD5) UUID
     * @param {string} name - Name to hash
     * @param {string|Uint8Array} namespace - Namespace UUID
     * @returns {string} UUID string
     */
    static v3(name: string, namespace: string | Uint8Array): string;
    /**
     * Generate a version 4 (random) UUID
     * @overload
     * @param {V4Options & { buf?: undefined }} [options] - Optional parameters
     * @returns {string} UUID string
     */
    static v4(options?: (RFCBufferOptions & {
        random?: Uint8Array;
    } & {
        buf?: undefined;
    }) | undefined): string;
    /**
     * Generate a version 4 (random) UUID, written into `options.buf`
     * @template {Uint8Array} T
     * @overload
     * @param {V4Options & { buf: T }} options - Options with the buffer to write into
     * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
     */
    static v4<T extends Uint8Array>(options: V4Options & {
        buf: T;
    }): T;
    /**
     * Generate a version 5 (namespace with SHA-1) UUID
     * @param {string} name - Name to hash
     * @param {string|Uint8Array} namespace - Namespace UUID
     * @returns {string} UUID string
     */
    static v5(name: string, namespace: string | Uint8Array): string;
    /**
     * Generate a version 6 (timestamp, reordered) UUID
     * @overload
     * @param {TimeOptions & { buf?: undefined }} [options] - Optional parameters
     * @returns {string} UUID string
     */
    static v6(options?: (RFCBufferOptions & {
        node?: ArrayLike<number>;
        clockseq?: number;
        msecs?: number;
        nsecs?: number;
    } & {
        buf?: undefined;
    }) | undefined): string;
    /**
     * Generate a version 6 (timestamp, reordered) UUID, written into `options.buf`
     * @template {Uint8Array} T
     * @overload
     * @param {TimeOptions & { buf: T }} options - Options with the buffer to write into
     * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
     */
    static v6<T extends Uint8Array>(options: TimeOptions & {
        buf: T;
    }): T;
    /**
     * Generate a version 7 (Unix Epoch) UUID
     * @overload
     * @param {V7Options & { buf?: undefined }} [options] - Optional parameters
     * @returns {string} UUID string
     */
    static v7(options?: (RFCBufferOptions & {
        msecs?: number;
    } & {
        buf?: undefined;
    }) | undefined): string;
    /**
     * Generate a version 7 (Unix Epoch) UUID, written into `options.buf`
     * @template {Uint8Array} T
     * @overload
     * @param {V7Options & { buf: T }} options - Options with the buffer to write into
     * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
     */
    static v7<T extends Uint8Array>(options: V7Options & {
        buf: T;
    }): T;
    /**
     * Generate a version 8 (custom/experimental) UUID
     * @overload
     * @param {V8Options & { buf?: undefined }} [options] - Optional parameters
     * @returns {string} UUID string
     */
    static v8(options?: (RFCBufferOptions & {
        data?: Uint8Array;
    } & {
        buf?: undefined;
    }) | undefined): string;
    /**
     * Generate a version 8 (custom/experimental) UUID, written into `options.buf`
     * @template {Uint8Array} T
     * @overload
     * @param {V8Options & { buf: T }} options - Options with the buffer to write into
     * @returns {T} `options.buf` itself, so its type is kept (a Buffer stays a Buffer)
     */
    static v8<T extends Uint8Array>(options: V8Options & {
        buf: T;
    }): T;
    /**
     * Convert UUID string to byte array
     * @param {string} uuid - UUID string
     * @returns {Uint8Array} 16-byte array
     */
    static parse(uuid: string): Uint8Array;
    /**
     * Convert byte array to UUID string
     * @param {ArrayLike<number>} bytes - 16-byte array (Uint8Array, Buffer or plain array)
     * @returns {string} UUID string
     */
    static stringify(bytes: ArrayLike<number>): string;
    /**
     * Validate UUID string format
     * @param {string} uuid - UUID string to validate
     * @returns {boolean} True if valid
     */
    static validateRFC(uuid: string): boolean;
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
    static version(uuid: string | Uint8Array | UUID): string | number | null;
    /**
     * Detect variant identifier (alias for version())
     * @param {string|Uint8Array|UUID} uuid - UUID string, buffer, or UUID instance
     * @returns {string|number|null} Version identifier
     * @deprecated Use UUID.version() instead
     */
    static detectVariant(uuid: string | Uint8Array | UUID): string | number | null;
    /**
     * Create a new UUID instance
     * @param {Uint8Array|string|null} data - Optional UUID data to parse
     */
    constructor(data?: Uint8Array | string | null);
    /**
     * The 16 UUID bytes.
     * @type {Uint8Array}
     * @private
     */
    private _buffer;
    /**
     * Parse UUID from existing data
     * @param {Uint8Array|string} data - UUID data to parse
     * @private
     */
    private _parseFromData;
    /**
     * Set 70-bit timestamp according to specification
     * @param {number|bigint|string|Date} timestampValue - Timestamp value (in seconds for versions 1, 3 and 5, milliseconds for versions 2, 4 and 6); any whole number within ±(2^69 - 1)
     * @param {import("./lib/timestamp.mjs").TimestampLayout} [layout] - Bit layout to write: "full" (versions 5 and 6), "ordered" (3 and 4) or "legacy" (1 and 2)
     * @private
     */
    private _setTimestamp;
    /**
     * Write the 69-bit stored magnitude (already in negative-ordering form) into segment A (bits 1-63) and bits 69-74
     * @param {bigint} storedMagnitude - Stored 69-bit magnitude
     * @param {import("./lib/timestamp.mjs").TimestampLayout} layout - Bit layout to write: "full" (versions 5 and 6), "ordered" (3 and 4) or "legacy" (1 and 2)
     * @private
     */
    private _setStoredMagnitude;
    /**
     * Read the 69-bit stored magnitude (negative-ordering form) from segment A and bits 69-74, choosing the layout by version
     * @returns {bigint} Stored 69-bit magnitude
     * @private
     */
    private _getStoredMagnitude;
    /**
     * Fill remaining bits with entropy while preserving immutable fields
     * @param {Uint8Array|null} [entropy] - Entropy data
     * @private
     */
    private _fillEntropy;
    /**
     * Set the variant field (internal method)
     * @param {number} variant - Variant value
     * @private
     */
    private _setVariant;
    /**
     * Set the subvariant field (internal method)
     * @param {number} subvariant - Subvariant value
     * @private
     */
    private _setSubvariant;
    /**
     * Set the version field (internal method)
     * @param {number} version - Version value
     * @private
     */
    private _setVersion;
    /**
     * Set the issuer ID field (internal method)
     * @param {number} issuerID - Issuer ID value
     * @private
     */
    private _setIssuerID;
    /**
     * Get the variant field
     * @returns {number} Variant value (should be 7 for these UUIDs)
     */
    getVariant(): number;
    /**
     * Get the subvariant field
     * @returns {number} Subvariant value
     */
    getSubvariant(): number;
    /**
     * Get the version field
     * @returns {number} Version value
     */
    getVersion(): number;
    /**
     * Get the issuer ID field
     * @returns {number|null} Issuer ID (0-ISSUER_ID_MASK) for an Issuer Variant UUID, null for any other UUID
     */
    getIssuerID(): number | null;
    /**
     * Check if this is a well-formed UUID: an RFC 4122/9562 id with a defined version (1-8),
     * the RFC Nil or Max id, or a CLDMV id (variant 111). NCS and Microsoft ids, and RFC-variant
     * ids with version 0 or 9-15, return false.
     * @returns {boolean} True for a well-formed UUID
     */
    isUUID(): boolean;
    /**
     * Check if this is a CLDMV id (variant bits 64-66 = 111): TA, TB, IA or a reserved
     * subvariant. The RFC Max id, whose bits are all ones, is an RFC id and returns false.
     * @returns {boolean} True for a CLDMV id
     */
    isCLDMV(): boolean;
    /**
     * Check if this is an Issuer Variant UUID
     * @returns {boolean} True if issuer variant
     */
    isIssuerVariant(): boolean;
    /**
     * Check if this is a Timestamp Variant UUID
     * @returns {boolean} True if timestamp variant
     */
    isTimestampVariant(): boolean;
    /**
     * Get the version/variant identifier (TA, TB, IA for CLDMV ids, or RFC version number)
     * @returns {string|number|null} Version identifier (e.g., "TA", "TB", "IA", 1-8 for RFC, 0 for Nil, 15 for Max, or null if invalid)
     * @example
     * uuid.version(); // => "TA" for Timestamp v5 (and the older v3 and v1)
     * uuid.version(); // => "TB" for Timestamp v6 (and the older v4 and v2)
     * uuid.version(); // => "IA" for Issuer v1
     * uuid.version(); // => 4 for RFC v4
     */
    version(): string | number | null;
    /**
     * Get issuer category based on issuer ID
     * @returns {string|null} Issuer category name, or null if not an Issuer Variant
     */
    getIssuerCategory(): string | null;
    /**
     * Check whether this is a Timestamp Variant UUID in an older layout: versions 1 and 2 (legacy low-word-first) or 3 and 4 (ordered, chronological only within ±(2^63 - 1))
     * Select stored ids to rewrite with {@link UUID.migrate}.
     * @returns {boolean} True for timestamp-variant versions 1 to 4
     */
    isLegacyTimestampLayout(): boolean;
    /**
     * The timestamp on one scale (100-ns ticks since the Unix epoch) for {@link UUID.compare}, or null for a UUID without a timestamp
     * @returns {bigint|null} 100-ns ticks, or null
     * @private
     */
    private _sortTime;
    /**
     * Get the timestamp a UUID holds: TA (seconds) and TB (milliseconds) ids, and RFC version 7 (Unix milliseconds) and versions 1 and 6 (100-ns intervals, converted to the Unix epoch). {@link UUID#getTimestampUnit} gives the unit.
     * @returns {number|bigint|null} Timestamp on the Unix epoch in the id's own unit: a number while it is a safe integer, an exact bigint past ±(2^53 - 1), or null for a UUID without a timestamp
     */
    getTimestamp(): number | bigint | null;
    /**
     * Get the timestamp a UUID holds as a bigint, exact across the whole range
     * @returns {bigint|null} Timestamp on the Unix epoch in the id's own unit (see {@link UUID#getTimestampUnit}), or null for a UUID without a timestamp
     */
    getTimestampBigInt(): bigint | null;
    /**
     * Get the unit of {@link UUID#getTimestamp}
     * @returns {"s"|"ms"|"100ns"|null} "s" for TA ids, "ms" for TB and RFC v7 ids, "100ns" for RFC v1 and v6 ids, null for a UUID without a timestamp
     */
    getTimestampUnit(): "s" | "ms" | "100ns" | null;
    /**
     * Convert UUID to string representation
     * @returns {string} UUID string with dashes
     */
    toString(): string;
    /**
     * Convert UUID to buffer
     * @returns {Bytes} UUID as a 16-byte copy: a Node Buffer (a Uint8Array subclass) in Node, a plain Uint8Array in environments without Buffer
     */
    toBuffer(): Bytes;
    /**
     * Return the primitive value of the UUID (string representation)
     * This allows UUIDs to be automatically converted to strings when used in string contexts
     * @returns {string} UUID string with dashes
     */
    valueOf(): string;
    /**
     * Convert UUID to JSON representation (as string)
     * @returns {string} UUID string with dashes
     */
    toJSON(): string;
    /**
     * Get the version/variant identifier (alias for version())
     * @returns {string|number|null} Version identifier
     * @deprecated Use .version() instead
     */
    getVariantIdentifier(): string | number | null;
    /**
     * Get detailed information about any UUID. Every UUID gets the same fields with the same
     * meaning; a field the id's variant doesn't define is null.
     * @returns {UUIDInfo} UUID information object
     */
    getInfo(): UUIDInfo;
    /**
     * Handle type coercion for different contexts
     * @returns {string} UUID string representation
     */
    [Symbol.toPrimitive](): string;
}
export namespace UUID {
    let NIL: string;
    let MAX: string;
    let DNS: string;
    let URL: string;
    let OID: string;
    let X500: string;
}
import { ISSUER_CATEGORIES } from "./lib/constants.mjs";
export { UUID as uuid, ISSUER_CATEGORIES };
//# sourceMappingURL=uuid.d.mts.map