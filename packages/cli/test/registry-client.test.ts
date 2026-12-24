import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";
import { defaultConfig } from "../src/config.js";
import { fetchRegistryIndex } from "../src/registry-client.js";

const children: ChildProcess[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

/**
 * A registry with an empty index, in its own process so it keeps running while
 * the test blocks this one. `cut` is how many requests lose their connection
 * with no answer; `idle` resets each connection that many ms after answering.
 * It sends a message for every request.
 */
async function registry({ cut = 0, idle = 0 }) {
  const source = `
    let cut = ${cut};
    const server = require("node:http").createServer((req, res) => {
      process.send("request");
      if (cut-- > 0) return req.socket.destroy();
      res.setHeader("content-type", "application/json");
      res.end("[]");
      if (${idle}) setTimeout(() => req.socket.resetAndDestroy(), ${idle});
    });
    server.listen(0, "127.0.0.1", () => process.send(server.address().port));
  `;
  const child = spawn(process.execPath, ["-e", source], { stdio: ["ignore", "inherit", "inherit", "ipc"] });
  children.push(child);
  const [port] = await once(child, "message");
  let requests = 0;
  child.on("message", () => requests++);
  const config = defaultConfig();
  config.registries["@tenso-ui"] = `http://127.0.0.1:${port}/{name}.json`;
  return { config, requests: () => requests };
}

describe("registry connections", () => {
  test("a connection closed while a package install blocks the process isn't reused", async () => {
    const { config, requests } = await registry({ idle: 100 });
    await fetchRegistryIndex(config);
    // The connection goes back to the pool a moment after the answer is read.
    await setTimeout(20);
    spawnSync(process.execPath, ["-e", "setTimeout(() => {}, 600)"]);
    assert.deepEqual(await fetchRegistryIndex(config), []);
    assert.equal(requests(), 2);
  });

  test("a request that loses its connection is sent once more", async () => {
    const { config, requests } = await registry({ cut: 1 });
    assert.deepEqual(await fetchRegistryIndex(config), []);
    assert.equal(requests(), 2);
  });

  test("a registry that keeps closing the connection fails after two tries", async () => {
    const { config, requests } = await registry({ cut: 10 });
    await assert.rejects(fetchRegistryIndex(config), /Couldn't reach http/);
    assert.equal(requests(), 2);
  });
});
