/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/lib/versions/rfc/v8.d.mts
 *	@Date: 2025-12-30T17:00:08-08:00 (1767142808)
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
 * Create a version 8 (custom/experimental) UUID
 * @param {object} [options] - Optional parameters
 * @param {Uint8Array} [options.data] - Custom data to fill the UUID (16 bytes)
 * @param {Uint8Array} [options.buf] - Buffer to write UUID into; when given, it is returned instead of a string
 * @param {number} [options.offset] - Offset in buffer to start writing
 * @returns {string|Uint8Array} UUID string or buffer
 * @example
 * // Generate with random data
 * v8();
 *
 * // Generate with custom data
 * const customData = new Uint8Array(16);
 * // Fill customData with your application-specific data
 * v8({ data: customData });
 */
export function v8(options?: {
    data?: Uint8Array<ArrayBufferLike> | undefined;
    buf?: Uint8Array<ArrayBufferLike> | undefined;
    offset?: number | undefined;
}): string | Uint8Array;
//# sourceMappingURL=v8.d.mts.map