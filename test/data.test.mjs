// The site is static, so broken data is the main way it can break.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const graph = JSON.parse(readFileSync(new URL("data/graph.json", root), "utf8"));
const nodeIds = new Set(graph.nodes.map((node) => node.id));

test("ids are unique", () => {
  assert.equal(nodeIds.size, graph.nodes.length);
  assert.equal(new Set(graph.missions.map((mission) => mission.id)).size, graph.missions.length);
});

test("sub-problems, missions and moves point to a barrier that exists", () => {
  for (const node of graph.nodes) if (node.parent) assert.ok(nodeIds.has(node.parent), node.id);
  for (const mission of graph.missions) assert.ok(nodeIds.has(mission.node), mission.id);
  for (const move of graph.moves) assert.ok(nodeIds.has(move.node), move.headline);
});

test("every sub-problem has a search query, and every paper an arXiv id", () => {
  for (const node of graph.nodes.filter((item) => item.parent)) {
    assert.ok(node.query, node.id);
    for (const paper of node.papers ?? []) assert.match(paper.id, /^\d{4}\.\d{4,5}(v\d+)?$/, node.id);
  }
});

test("moves have a date and a secure link", () => {
  for (const move of graph.moves) {
    assert.match(move.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(move.url, /^https:\/\//);
  }
});

test("all JSON data files can be read, and the main pages exist", () => {
  JSON.parse(readFileSync(new URL("data/completed.json", root), "utf8"));
  for (const page of ["index.html", "globe/index.html", "essay/index.html", "missions/index.html", "weekly/index.html", "embed/index.html"])
    assert.ok(existsSync(new URL(page, root)), page);
});
