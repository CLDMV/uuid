/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: types/src/lib/rng-browser.d.mts
 *	@Date: 2026-08-17T00:00:00-08:00 (1786953600)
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
 * Browser entropy source (selected via the "browser" export condition on ./rng)
 */
/**
 * Generate cryptographically secure random bytes via the Web Crypto API.
 * @param {number} byteCount - Number of bytes to generate
 * @returns {Uint8Array} Random bytes
 */
export function randomBytes(byteCount: number): Uint8Array;
//# sourceMappingURL=rng-browser.d.mts.map