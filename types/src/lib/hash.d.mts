/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/lib/hash.d.mts
 *	@Date: 2026-08-17T10:00:19-07:00 (1786986019)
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
 * Compute an MD5 digest of namespaceBytes || utf8(name).
 * @param {Uint8Array} namespaceBytes - Namespace UUID bytes
 * @param {string} name - Name to hash
 * @returns {Uint8Array} 16-byte digest
 */
export function md5(namespaceBytes: Uint8Array, name: string): Uint8Array;
/**
 * Compute a SHA-1 digest of namespaceBytes || utf8(name).
 * @param {Uint8Array} namespaceBytes - Namespace UUID bytes
 * @param {string} name - Name to hash
 * @returns {Uint8Array} 20-byte digest
 */
export function sha1(namespaceBytes: Uint8Array, name: string): Uint8Array;
/**
 * Compute a SHA-256 digest of `bytes`.
 * @param {Uint8Array} bytes - Message to hash
 * @returns {Uint8Array} 32-byte digest
 */
export function sha256(bytes: Uint8Array): Uint8Array;
//# sourceMappingURL=hash.d.mts.map