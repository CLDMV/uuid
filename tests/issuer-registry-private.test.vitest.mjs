/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: tests/issuer-registry-private.test.vitest.mjs
 *	@Date: 2026-11-28T12:00:00-08:00 (1795896000)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-11-28T12:00:00-08:00 (1795896000)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Issuer Registry Privacy Test Suite
 *
 * The registry's entries may only change through registerCategoryA, registerCategoryB,
 * reserveFutureRFCBlock and import, which validate what they store. Nothing the registry
 * or the package returns may give a caller a way around them.
 */

import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as pkg from "@cldmv/uuid";
import { UUID, ISSUER_CATEGORIES } from "@cldmv/uuid";
import { IssuerRegistry } from "../src/lib/issuer-registry.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Every property name on an object and its prototype chain, up to Object.prototype.
 * @param {object} obj - Object to inspect
 * @returns {string[]} Property names
 */
function allPropertyNames(obj) {
	const names = new Set();
	for (let o = obj; o && o !== Object.prototype && o !== Function.prototype; o = Object.getPrototypeOf(o)) {
		for (const name of Object.getOwnPropertyNames(o)) names.add(name);
	}
	return [...names];
}

/**
 * Walk everything reachable through own properties (and static class members) from a root,
 * calling visit on each object.
 * @param {unknown} root - Starting value
 * @param {(value: object, trail: string) => void} visit - Called for each object found
 */
function walk(root, visit) {
	const seen = new Set();
	const stack = [[root, "root"]];
	while (stack.length) {
		const [value, trail] = stack.pop();
		if (value === null || (typeof value !== "object" && typeof value !== "function") || seen.has(value)) continue;
		seen.add(value);
		visit(value, trail);
		for (const name of Object.getOwnPropertyNames(value)) {
			if (name === "prototype" || name === "caller" || name === "arguments" || name === "callee") continue;
			const desc = Object.getOwnPropertyDescriptor(value, name);
			if (desc && "value" in desc) stack.push([desc.value, `${trail}.${name}`]);
		}
	}
}

describe("IssuerRegistry state is private", () => {
	it("has no _registry property and no _-prefixed members", () => {
		const registry = new IssuerRegistry();
		expect("_registry" in registry).toBe(false);
		const underscored = allPropertyNames(registry).filter((name) => name.startsWith("_"));
		expect(underscored).toEqual([]);
	});

	it("exposes no Map through any property", () => {
		const registry = new IssuerRegistry();
		const maps = [];
		for (const name of allPropertyNames(registry)) {
			if (registry[name] instanceof Map) maps.push(name);
		}
		expect(maps).toEqual([]);
	});

	it("doesn't let the shared instance on UUID be read or swapped", async () => {
		const registry = await UUID.getRegistry();
		expect("_registryInstance" in UUID).toBe(false);
		expect(allPropertyNames(UUID).filter((name) => /registry/i.test(name) && name !== "getRegistry")).toEqual([]);
		expect(await UUID.getRegistry()).toBe(registry);
	});

	it("hands concurrent getRegistry() callers the same instance", async () => {
		// Fresh module graph, so the shared instance hasn't been created yet.
		const { UUID: FreshUUID } = await import("../src/uuid.mjs?concurrent");
		const [a, b] = await Promise.all([FreshUUID.getRegistry(), FreshUUID.getRegistry()]);
		expect(a).toBe(b);
	});
});

describe("IssuerRegistry returns frozen copies", () => {
	it("getIssuer returns a frozen entry that can't change the registry", () => {
		const registry = new IssuerRegistry();
		const entry = registry.getIssuer(2);
		expect(Object.isFrozen(entry)).toBe(true);
		expect(() => {
			entry.name = "Hijacked";
		}).toThrow(TypeError);
		expect(registry.getIssuer(2).name).toBe("Example Corp");
	});

	it("reserved entries can't be marked mutable through a returned entry", () => {
		const registry = new IssuerRegistry();
		const entry = registry.getIssuer(ISSUER_CATEGORIES.DRAFTER_RESERVED);
		expect(() => {
			entry.immutable = false;
		}).toThrow(TypeError);
		expect(registry.getIssuer(ISSUER_CATEGORIES.DRAFTER_RESERVED).immutable).toBe(true);
	});

	it("a returned registeredAt Date can't move the stored date", () => {
		const registry = new IssuerRegistry();
		registry.registerCategoryA(3, "A3", "a");
		const stored = registry.getIssuer(3).registeredAt.getTime();
		registry.getIssuer(3).registeredAt.setTime(0);
		expect(registry.getIssuer(3).registeredAt.getTime()).toBe(stored);
	});

	it("getByCategory returns a frozen array of frozen entries", () => {
		const registry = new IssuerRegistry();
		const list = registry.getByCategory("Category A");
		expect(Object.isFrozen(list)).toBe(true);
		expect(list.every((entry) => Object.isFrozen(entry))).toBe(true);
		expect(() => list.push({ id: 9 })).toThrow(TypeError);
		expect(() => {
			list[0].name = "Hijacked";
		}).toThrow(TypeError);
		expect(registry.getByCategory("Category A")[0].name).toBe("Example Corp");
	});

	it("export() returns copies that don't write back into the registry", () => {
		const registry = new IssuerRegistry();
		registry.registerCategoryB(300, "B300", "b");
		const data = registry.export();
		data.registry[300].name = "Hijacked";
		data.registry[300].registeredAt.setTime(0);
		data.registry[2].name = "Hijacked";
		expect(registry.getIssuer(300).name).toBe("B300");
		expect(registry.getIssuer(300).registeredAt.getTime()).not.toBe(0);
		expect(registry.getIssuer(2).name).toBe("Example Corp");
	});

	it("import() keeps its own copy of the data it was given", () => {
		const registry = new IssuerRegistry();
		const data = { registry: { 5: { name: "Imported", category: "Category A", description: "i", meta: { owner: "x" }, tags: ["t1"] } } };
		registry.import(data);
		data.registry[5].name = "Hijacked";
		data.registry[5].meta.owner = "y";
		expect(registry.getIssuer(5).name).toBe("Imported");
		expect(registry.getIssuer(5).meta.owner).toBe("x");
		data.registry[5].tags.push("t2");
		const { tags } = registry.getIssuer(5);
		expect(tags).toEqual(["t1"]);
		expect(Object.isFrozen(tags)).toBe(true);
	});

	it("UUID.getIssuerInfo returns a frozen entry", async () => {
		const info = await UUID.getIssuerInfo(2);
		expect(Object.isFrozen(info)).toBe(true);
		expect(() => {
			info.name = "Hijacked";
		}).toThrow(TypeError);
		expect((await UUID.getIssuerInfo(2)).name).toBe("Example Corp");
	});
});

describe("the raw issuer data isn't reachable", () => {
	it("src/ has no issuers.json and the registry imports no JSON module", () => {
		expect(existsSync(path.join(repoRoot, "src/data/issuers.json"))).toBe(false);
		const source = readFileSync(path.join(repoRoot, "src/lib/issuer-registry.mjs"), "utf8");
		expect(source).not.toMatch(/\.json["']/);
	});

	it("nothing exported by the package leads to the issuer data", async () => {
		const offenders = [];
		const visit = (value, trail) => {
			if (Object.hasOwn(value, "categoryA") || Object.hasOwn(value, "categoryB") || value instanceof Map) offenders.push(trail);
		};
		walk(pkg, visit);
		walk(await UUID.getRegistry(), visit);
		expect(offenders).toEqual([]);
	});

	it("ISSUER_CATEGORIES can't be changed to widen the registry's ranges", () => {
		expect(Object.isFrozen(ISSUER_CATEGORIES)).toBe(true);
		expect(() => {
			ISSUER_CATEGORIES.CATEGORY_A_END = 1023;
		}).toThrow(TypeError);
		const registry = new IssuerRegistry();
		expect(() => registry.registerCategoryA(600, "bad", "bad")).toThrow(/Category A issuer ID/);
	});
});

describe("register* and reserve* keep their validation", () => {
	it("register* add entries", () => {
		const registry = new IssuerRegistry();
		expect(registry.registerCategoryA(3, "A3", "a")).toBe(true);
		expect(registry.registerCategoryB(257, "B257", "b")).toBe(true);
		expect(registry.getIssuer(3)).toMatchObject({ name: "A3", category: "Category A", reserved: false });
		expect(registry.getIssuer(257)).toMatchObject({ name: "B257", category: "Category B", reserved: false });
		expect(registry.isAvailable(3)).toBe(false);
	});

	it("register* refuse duplicates", () => {
		const registry = new IssuerRegistry();
		registry.registerCategoryA(3, "A3", "a");
		expect(() => registry.registerCategoryA(3, "again", "a")).toThrow(/already registered/);
		expect(() => registry.registerCategoryB(ISSUER_CATEGORIES.SPEC_ORIGINATOR, "spec", "b")).toThrow(/already registered/);
		expect(registry.getIssuer(3).name).toBe("A3");
	});

	it("register* refuse out-of-range and non-integer IDs", () => {
		const registry = new IssuerRegistry();
		expect(() => registry.registerCategoryA(256, "x", "x")).toThrow(/Category A issuer ID/);
		expect(() => registry.registerCategoryA(0, "x", "x")).toThrow(/Category A issuer ID/);
		expect(() => registry.registerCategoryB(512, "x", "x")).toThrow(/Category B issuer ID/);
		expect(() => registry.registerCategoryA(2.5, "x", "x")).toThrow(/Invalid issuer ID/);
		expect(() => registry.registerCategoryB(2048, "x", "x")).toThrow(/Invalid issuer ID/);
	});

	it("reserveFutureRFCBlock refuses blocks outside 512-1023 without any test setup", () => {
		const registry = new IssuerRegistry();
		expect(() => registry.reserveFutureRFCBlock(3, 16, "inside Category A")).toThrow(/Invalid future RFC range/);
		expect(() => registry.reserveFutureRFCBlock(1016, 16, "past the end")).toThrow(/Invalid future RFC range/);
		expect(() => registry.reserveFutureRFCBlock(512.5, 16, "not an integer")).toThrow(/Invalid future RFC range/);
		expect(() => registry.reserveFutureRFCBlock(512, 16.5, "not an integer")).toThrow(/Invalid future RFC range/);
		expect(registry.getIssuer(3)).toBe(null);
		expect(registry.reserveFutureRFCBlock(512, 16, "first block")).toBe(true);
		expect(registry.getIssuer(527)).toMatchObject({ category: "Future RFC", reserved: true });
	});

	it("getStats counts the free Future RFC IDs", () => {
		const registry = new IssuerRegistry();
		expect(registry.getStats().available.futureRFC).toBe(512);
		registry.reserveFutureRFCBlock(512, 16, "block");
		expect(registry.getStats().available.futureRFC).toBe(496);
	});

	it("import() takes back what export() wrote, Future RFC blocks included", () => {
		const source = new IssuerRegistry();
		source.registerCategoryA(3, "A3", "a");
		source.registerCategoryB(300, "B300", "b");
		source.reserveFutureRFCBlock(512, 16, "block");
		const target = new IssuerRegistry();
		target.import(source.export());
		expect(target.getIssuer(3)).toMatchObject({ name: "A3", category: "Category A" });
		expect(target.getIssuer(300)).toMatchObject({ name: "B300", category: "Category B" });
		expect(target.getIssuer(520)).toMatchObject({ category: "Future RFC", reserved: true, blockStart: 512 });
		expect(target.getStats()).toEqual(source.getStats());
	});

	it("import() refuses entries outside their category's range", () => {
		const registry = new IssuerRegistry();
		expect(() => registry.import({ registry: { 600: { name: "x", category: "Category A" } } })).toThrow(/Category A issuer ID/);
		expect(() => registry.import({ registry: { 2048: { name: "x", category: "Category B" } } })).toThrow(/Invalid issuer ID/);
		expect(() => registry.import({ registry: { 20: { name: "x", category: "Future RFC" } } })).toThrow(/Future RFC issuer ID/);
		expect(() => registry.import({ registry: { 20: { name: "x", category: "Reserved" } } })).toThrow(/category/i);
		expect(() => registry.import({ registry: { 20: null } })).toThrow(/entry/i);
		expect(() => registry.import(null)).toThrow(/Invalid import data format/);
		// A refused import leaves the registry as it was.
		expect(registry.getIssuer(2).name).toBe("Example Corp");
	});
});

const distEntry = path.join(repoRoot, "dist/index.mjs");

describe.skipIf(!existsSync(distEntry))("the built dist/", () => {
	it("contains no JSON module import", () => {
		const files = readdirSync(path.join(repoRoot, "dist"), { recursive: true }).filter((f) => String(f).endsWith(".mjs"));
		expect(files.length).toBeGreaterThan(0);
		for (const file of files) {
			const code = readFileSync(path.join(repoRoot, "dist", String(file)), "utf8");
			expect(code, String(file)).not.toMatch(/\bfrom\s*["'][^"']+\.json["']|\bimport\s*\(?\s*["'][^"']+\.json["']|type\s*:\s*["']json["']/);
		}
	});

	it("loads in plain Node and serves the issuer data", () => {
		const res = spawnSync(
			process.execPath,
			[
				"--input-type=module",
				"-e",
				"import { UUID } from '@cldmv/uuid'; const i = await UUID.getIssuerInfo(256); console.log(JSON.stringify([i.name, Object.isFrozen(i)]));"
			],
			{ cwd: repoRoot, encoding: "utf8" }
		);
		expect(res.stderr).toBe("");
		expect(res.status).toBe(0);
		expect(JSON.parse(res.stdout)).toEqual(["Example Open Source Project", true]);
	});
});
