/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/lib/versions/rfc/v35.d.mts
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
 * Create a version 3 (namespace with MD5) UUID
 * @param {string} name - Name to hash
 * @param {string|Uint8Array} namespace - Namespace UUID
 * @param {Uint8Array} [buf] - Optional buffer to write into; when given, it is returned instead of a string
 * @param {number} [offset] - Optional offset in buffer
 * @returns {string|Uint8Array} UUID string or buffer
 */
export function v3(name: string, namespace: string | Uint8Array, buf?: Uint8Array, offset?: number): string | Uint8Array;
/**
 * Create a version 5 (namespace with SHA-1) UUID
 * @param {string} name - Name to hash
 * @param {string|Uint8Array} namespace - Namespace UUID
 * @param {Uint8Array} [buf] - Optional buffer to write into; when given, it is returned instead of a string
 * @param {number} [offset] - Optional offset in buffer
 * @returns {string|Uint8Array} UUID string or buffer
 */
export function v5(name: string, namespace: string | Uint8Array, buf?: Uint8Array, offset?: number): string | Uint8Array;
//# sourceMappingURL=v35.d.mts.map