/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/lib/versions/rfc/utils.d.mts
 *	@Date: 2025-12-30T17:00:08-08:00 (1767142808)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-12-04T20:33:13-08:00 (1796445193)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Convert UUID string to array of bytes
 * @param {string} uuid - UUID string with or without dashes
 * @returns {Uint8Array} 16-byte array
 * @example
 * parse('6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b');
 * // => Uint8Array(16) [110, 192, 189, 127, 17, 192, 67, 218, 151, 94, 42, 138, 217, 235, 174, 11]
 */
export function parse(uuid: string): Uint8Array;
/**
 * Convert array of bytes to UUID string
 * @param {ArrayLike<number>} bytes - 16-byte array
 * @returns {string} UUID string with dashes
 * @example
 * stringify([110, 192, 189, 127, 17, 192, 67, 218, 151, 94, 42, 138, 217, 235, 174, 11]);
 * // => '6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b'
 */
export function stringify(bytes: ArrayLike<number>): string;
/**
 * Test a string to see if it is a valid UUID
 * @param {string} uuid - UUID string to validate
 * @returns {boolean} True if valid UUID format
 * @example
 * validate('6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b'); // => true
 * validate('not-a-uuid'); // => false
 */
export function validate(uuid: string): boolean;
/**
 * Detect RFC version of a UUID
 * @param {string} uuid - UUID string to check
 * @returns {number|null} Version number (1-8) or null if invalid
 * @example
 * version('6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b'); // => 4
 */
export function version(uuid: string): number | null;
/**
 * The 60-bit timestamp of an RFC version 1 or 6 UUID: 100-ns intervals since 1582-10-15.
 * @param {number} [msecs] - Milliseconds since the Unix epoch (default: now); a fraction is floored
 * @param {number} [nsecs] - Additional 100-ns intervals (0-9999)
 * @returns {bigint} Timestamp, masked to 60 bits
 */
export function gregorianTicks(msecs?: number, nsecs?: number): bigint;
//# sourceMappingURL=utils.d.mts.map