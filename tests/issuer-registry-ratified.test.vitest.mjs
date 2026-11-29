/**
 *
 *	@Project: @cldmv/uuid
 *	@Filename: tests/issuer-registry-ratified.test.vitest.mjs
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
 * Ratified Issuer Entries Test Suite
 *
 * Ratified entries are the ones that ship with the package: the reserved IDs (0, 1, 404) and
 * the bundled Category A and B issuers. Nothing may change, replace or remove them. Entries
 * added at runtime through register* or reserveFutureRFCBlock aren't ratified.
 */

import { describe, it, expect } from "vitest";
import { IssuerRegistry } from "../src/lib/issuer-registry.mjs";
import { ISSUER_CATEGORIES } from "../src/lib/constants.mjs";

const RATIFIED_IDS = [ISSUER_CATEGORIES.UNASSIGNED, ISSUER_CATEGORIES.DRAFTER_RESERVED, ISSUER_CATEGORIES.SPEC_ORIGINATOR, 2, 256];

/**
 * A registry with one runtime entry of each kind.
 * @returns {IssuerRegistry} Registry
 */
function populated() {
	const registry = new IssuerRegistry();
	registry.registerCategoryA(3, "A3", "a");
	registry.registerCategoryB(300, "B300", "b");
	registry.reserveFutureRFCBlock(512, 16, "block");
	return registry;
}

describe("ratified flag", () => {
	it("marks the shipped entries ratified and runtime entries not", () => {
		const registry = populated();
		for (const id of RATIFIED_IDS) expect(registry.getIssuer(id)?.ratified, `ID ${id}`).toBe(true);
		for (const id of [3, 300, 512, 527]) expect(registry.getIssuer(id)?.ratified, `ID ${id}`).toBe(false);
	});

	it("shows the flag on getByCategory entries", () => {
		const registry = populated();
		const byId = Object.fromEntries(registry.getByCategory("Category A").map((e) => [e.id, e.ratified]));
		expect(byId).toEqual({ 2: true, 3: false });
		expect(registry.getByCategory("Reserved").every((e) => e.ratified === true)).toBe(true);
	});

	it("can't be flipped on a returned copy", () => {
		const entry = new IssuerRegistry().getIssuer(2);
		expect(() => {
			entry.ratified = false;
		}).toThrow(TypeError);
	});

	it("is reflected in export()", () => {
		const { registry } = populated().export();
		for (const id of RATIFIED_IDS) expect(registry[id].ratified, `ID ${id}`).toBe(true);
		expect(registry[3].ratified).toBe(false);
		expect(registry[512].ratified).toBe(false);
	});

	it("is counted by getStats()", () => {
		const registry = populated();
		const stats = registry.getStats();
		expect(stats.ratified).toBe(RATIFIED_IDS.length);
		expect(stats.total).toBe(RATIFIED_IDS.length + 2 + 16);
		expect(new IssuerRegistry().getStats().ratified).toBe(RATIFIED_IDS.length);
	});
});

describe("nothing changes a ratified entry", () => {
	it("register* refuse a ratified ID", () => {
		const registry = new IssuerRegistry();
		expect(() => registry.registerCategoryA(2, "x", "x")).toThrow(/already registered/);
		expect(() => registry.registerCategoryB(256, "x", "x")).toThrow(/already registered/);
		expect(() => registry.registerCategoryB(ISSUER_CATEGORIES.SPEC_ORIGINATOR, "x", "x")).toThrow(/already registered/);
		expect(() => registry.registerCategoryA(ISSUER_CATEGORIES.UNASSIGNED, "x", "x")).toThrow(/Category A issuer ID/);
		expect(() => registry.registerCategoryA(ISSUER_CATEGORIES.DRAFTER_RESERVED, "x", "x")).toThrow(/Category A issuer ID/);
		expect(registry.getIssuer(2).name).toBe("Example Corp");
		expect(registry.getIssuer(256).name).toBe("Example Open Source Project");
	});

	it("reserveFutureRFCBlock can't cover a ratified ID", () => {
		const registry = new IssuerRegistry();
		for (const start of [0, 2, 250, 400]) {
			expect(() => registry.reserveFutureRFCBlock(start, 16, "overlap")).toThrow(/Invalid future RFC range/);
		}
		expect(registry.getIssuer(404).name).toBe("Specification Originator");
	});

	it("the registry has no method that removes or resets entries", () => {
		const methods = Object.getOwnPropertyNames(IssuerRegistry.prototype)
			.filter((name) => name !== "constructor")
			.sort();
		expect(methods).toEqual(
			[
				"export",
				"getByCategory",
				"getIssuer",
				"getNextAvailable",
				"getStats",
				"import",
				"isAvailable",
				"registerCategoryA",
				"registerCategoryB",
				"reserveFutureRFCBlock"
			].sort()
		);
	});
});

describe("import() and ratified entries", () => {
	it("refuses a payload that changes a ratified entry, naming the ID", () => {
		for (const id of RATIFIED_IDS) {
			const registry = populated();
			const before = registry.export().registry;
			const payload = registry.export();
			payload.registry[id] = { ...payload.registry[id], description: "changed" };
			expect(() => registry.import(payload), `ID ${id}`).toThrow(new RegExp(`Issuer ID ${id}\\b.*ratified`));
			expect(registry.export().registry).toEqual(before);
		}
	});

	it("refuses a payload that replaces a ratified entry with a different category", () => {
		const registry = populated();
		const before = registry.export().registry;
		expect(() =>
			registry.import({ registry: { 256: { name: "Replacement", category: "Category B", description: "r", ratified: false } } })
		).toThrow(/Issuer ID 256\b.*ratified/);
		expect(() => registry.import({ registry: { 2: { name: "Example Corp", category: "Category A" } } })).toThrow(/Issuer ID 2\b.*ratified/);
		const renamed = { ...registry.export().registry[2] };
		renamed.homepage = renamed.website;
		delete renamed.website;
		expect(() => registry.import({ registry: { 2: renamed } })).toThrow(/Issuer ID 2\b.*ratified/);
		expect(registry.export().registry).toEqual(before);
	});

	it("refuses a payload that marks a runtime ID ratified", () => {
		const registry = populated();
		expect(() => registry.import({ registry: { 5: { name: "x", category: "Category A", ratified: true } } })).toThrow(
			/Issuer ID 5\b.*ratified/
		);
		expect(registry.getIssuer(5)).toBe(null);
		expect(registry.getIssuer(3).name).toBe("A3");
	});

	it("keeps ratified entries the payload leaves out", () => {
		const registry = populated();
		registry.import({ registry: { 5: { name: "Five", category: "Category A", description: "f" } } });
		for (const id of RATIFIED_IDS) expect(registry.getIssuer(id)?.ratified, `ID ${id}`).toBe(true);
		expect(registry.getIssuer(2).name).toBe("Example Corp");
		expect(registry.getIssuer(5)).toMatchObject({ name: "Five", ratified: false });
	});

	it("replaces only the runtime entries", () => {
		const registry = populated();
		registry.import({ registry: { 5: { name: "Five", category: "Category A", description: "f" } } });
		expect(registry.getIssuer(3)).toBe(null);
		expect(registry.getIssuer(300)).toBe(null);
		expect(registry.getIssuer(512)).toBe(null);
		expect(registry.getStats().total).toBe(RATIFIED_IDS.length + 1);
	});

	it("accepts its own export, also after a JSON round trip, and before the ratified flag existed", () => {
		const source = populated();
		const json = JSON.parse(JSON.stringify(source.export()));
		const target = new IssuerRegistry();
		target.import(json);
		expect(target.getIssuer(3)).toMatchObject({ name: "A3", ratified: false });
		expect(target.getIssuer(2)).toMatchObject({ name: "Example Corp", ratified: true });

		const legacy = source.export();
		for (const entry of Object.values(legacy.registry)) delete entry.ratified;
		const fromLegacy = new IssuerRegistry();
		fromLegacy.import(legacy);
		expect(fromLegacy.getIssuer(2)?.ratified).toBe(true);
		expect(fromLegacy.getIssuer(300)).toMatchObject({ name: "B300", ratified: false });
	});
});
