/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: tests/cjs/entry.test.cjs
 *	@Date: 2026-10-03T10:18:01-07:00 (1791047881)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T09:53:48-08:00 (1795888428)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Entry-point tests. These run under Node's own test runner (`node --test`), not Vitest:
 * Vitest loads files through its own module runner, so it cannot show whether a plain
 * `require()` of the package works the way it does for a CommonJS consumer. `test:cjs`
 * builds dist/ first and runs this file with --conditions=uuid-dev.
 */
"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "../..");
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const ESM_KEYS = ["ISSUER_CATEGORIES", "UUID", "default", "uuid"];
const REMOVED_STATICS = ["DNS", "MAX", "NIL", "OID", "URL", "X500"];

/**
 * Checks the CJS entry shape: require() returns the module object (the ESM entry exports two
 * distinct values, so the generic shim does not collapse it to one), with the same objects as
 * the ESM entry's. The UUID statics are reached through UUID, not at the top level.
 * @param {object} required - What require() returned.
 * @param {object} esm - The ESM namespace of the sibling index.mjs.
 */
function assertSameShape(required, esm) {
	assert.equal(typeof required, "object");
	assert.deepEqual(Object.keys(esm).sort(), ESM_KEYS);
	assert.equal(required.UUID, esm.UUID);
	assert.equal(required.uuid, esm.UUID);
	assert.equal(required.default, esm.UUID);
	assert.equal(required.ISSUER_CATEGORIES, esm.ISSUER_CATEGORIES);
	assert.ok(required.ISSUER_CATEGORIES);
	for (const key of REMOVED_STATICS) {
		assert.ok(!Object.hasOwn(required, key), `${key} must not be a top-level key`);
		assert.ok(key in required.UUID, `UUID.${key}`);
	}
	assert.match(String(required.UUID.v4()), UUID_PATTERN);
	// Two distinct values: the shim must hand back the module object untouched, not decorate one export.
	assert.ok(!Object.hasOwn(required.UUID, "default"), "UUID must not gain a .default property");
	assert.ok(!Object.hasOwn(required.UUID, "ISSUER_CATEGORIES"), "UUID must not gain an ISSUER_CATEGORIES property");
}

/**
 * Runs an ESM snippet from the repo root with a scrubbed environment (no CI flags or
 * NODE_OPTIONS leaking in from the machine running the suite).
 * @param {string[]} nodeArgs - Extra node CLI flags.
 * @param {string} code - Module source to evaluate.
 * @returns {import("node:child_process").SpawnSyncReturns<string>} The child's result.
 */
function runModule(nodeArgs, code) {
	return spawnSync(process.execPath, [...nodeArgs, "--input-type=module", "-e", code], {
		cwd: repoRoot,
		env: { PATH: process.env.PATH },
		encoding: "utf8"
	});
}

test("dist: require() returns the module object with the same exports as import", async () => {
	const required = require("../../dist/index.cjs");
	const { UUID } = required;
	const esm = await import("../../dist/index.mjs");
	assertSameShape(required, esm);
	assert.equal(UUID.name, "UUID");
	assert.match(String(UUID.TB()), UUID_PATTERN);
	assert.equal((await UUID.getIssuerInfo(2)).category, "Category A");
});

test("src: src/index.cjs loads from source with the same shape", async () => {
	const required = require("../../src/index.cjs");
	const esm = await import("../../src/index.mjs");
	assertSameShape(required, esm);
});

test("dist/index.cjs is a verbatim copy of src/index.cjs", () => {
	assert.equal(
		fs.readFileSync(path.join(repoRoot, "dist/index.cjs"), "utf8"),
		fs.readFileSync(path.join(repoRoot, "src/index.cjs"), "utf8")
	);
});

test("require() fails with a clear message where Node.js has no require(esm)", () => {
	// --no-experimental-require-module turns require(esm) off, which is what Node.js
	// versions before 20.19 / 22.13 look like to the entry.
	const res = spawnSync(process.execPath, ["--no-experimental-require-module", "-e", "require('./dist/index.cjs')"], {
		cwd: repoRoot,
		encoding: "utf8"
	});

	assert.notEqual(res.status, 0);
	assert.match(res.stderr, /ERR_REQUIRE_ESM/);
	assert.match(res.stderr, /require\(\) needs Node\.js \^20\.19\.0 or >=22\.13\.0/);
	assert.match(res.stderr, /import\(\)/);
});

test("the uuid-dev condition routes require() and import() of the package to src/", async () => {
	// This file runs with --conditions=uuid-dev (package.json "test:cjs"), so the package's
	// self-reference resolves through that branch of the "." export.
	assert.equal(require.resolve("@cldmv/uuid"), path.join(repoRoot, "src", "index.cjs"));
	assert.equal(require("@cldmv/uuid"), require("../../src/index.cjs"));
	const esm = await import("@cldmv/uuid");
	assert.equal(esm.UUID, (await import("../../src/index.mjs")).UUID);
});

test("without the condition the package resolves to dist/", () => {
	const res = runModule([], `console.log(import.meta.resolve("@cldmv/uuid"), import.meta.resolve("@cldmv/uuid/rng"));`);
	assert.equal(res.status, 0, res.stderr);
	const [root, rng] = res.stdout.trim().split(" ");
	assert.ok(root.endsWith("/dist/index.mjs"), root);
	assert.ok(rng.endsWith("/dist/lib/rng.mjs"), rng);
});

test("dist/ mirrors src/ one file per module and keeps the rng/bytes/hash subpaths as package imports", () => {
	const src = path.join(repoRoot, "src");
	const dist = path.join(repoRoot, "dist");
	const modules = fs
		.readdirSync(src, { recursive: true })
		.map(String)
		.filter((file) => file.endsWith(".mjs"));
	for (const file of modules) assert.ok(fs.existsSync(path.join(dist, file)), `dist/${file} is missing`);
	const built = fs
		.readdirSync(dist, { recursive: true })
		.map(String)
		.filter((file) => file.endsWith(".mjs"));
	assert.deepEqual(built.sort(), modules.sort());
	const read = (file) => fs.readFileSync(path.join(dist, file), "utf8");
	// Nothing is bundled: the entry only re-exports ./uuid.mjs, and only uuid.mjs defines the UUID
	// class (keepNames writes its name as a `,"UUID")` call next to the class).
	assert.match(read("index.mjs"), /from\s*["']\.\/uuid\.mjs["']/);
	assert.deepEqual(
		built.filter((file) => /,"UUID"\)/.test(read(file))),
		["uuid.mjs"]
	);
	// Kept as package imports, so a browser bundler still picks the "browser" variants.
	const uuid = read("uuid.mjs");
	for (const subpath of ["rng", "bytes"]) assert.match(uuid, new RegExp(`["']@cldmv/uuid/${subpath}["']`), subpath);
	assert.match(read("lib/versions/rfc/v35.mjs"), /["']@cldmv\/uuid\/hash["']/);
	// The issuer data is inlined in the registry, not imported from a JSON file.
	assert.doesNotMatch(read("lib/issuer-registry.mjs"), /issuers\.json/);
	assert.match(read("lib/issuer-registry.mjs"), /Example Corp/);
	assert.equal(read("index.cjs"), fs.readFileSync(path.join(src, "index.cjs"), "utf8"));
});

test("dist/main.mjs re-exports dist/index.mjs instead of carrying a second bundle", () => {
	const alias = fs.readFileSync(path.join(repoRoot, "dist/main.mjs"), "utf8");
	assert.match(alias, /from\s*["']\.\/index\.mjs["']/);
	assert.doesNotMatch(alias, /class \w+\{static\{/);
	assert.ok(alias.length < 1024, `dist/main.mjs is ${alias.length} bytes`);
});

test("the deprecated ./main alias warns once and exports the root's objects (dist)", () => {
	// dist/ is loaded by path, so no condition is needed.
	const ok = runModule(
		[],
		`const a = await import("./dist/main.mjs"); await import("./dist/main.mjs");
		const root = await import("./dist/index.mjs");
		if (a.UUID !== root.UUID || a.default !== root.default || a.uuid !== root.uuid || a.ISSUER_CATEGORIES !== root.ISSUER_CATEGORIES) process.exit(2);
		console.log(JSON.stringify(Object.keys(a).sort()));`
	);
	assert.equal(ok.status, 0, ok.stderr);
	assert.deepEqual(JSON.parse(ok.stdout), ESM_KEYS);
	assert.equal(ok.stderr.match(/CLDMV_UUID_MAIN/g)?.length, 1, ok.stderr);
	assert.match(ok.stderr, /DeprecationWarning: "@cldmv\/uuid\/main" is deprecated; import "@cldmv\/uuid" instead\./);
});
