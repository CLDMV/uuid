/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: .configs/prettier.config.mjs
 *	@Date: 2026-11-07T01:32:44+00:00 (1794015164)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T09:53:36-08:00 (1795888416)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

import base from "@cldmv/configs/prettier.json" with { type: "json" };

// No .jsonv files in this repository, so the jsonv plugin and its override are dropped.
export default {
	...base,
	plugins: [],
	overrides: base.overrides.filter((entry) => entry.files !== "*.jsonv")
};
